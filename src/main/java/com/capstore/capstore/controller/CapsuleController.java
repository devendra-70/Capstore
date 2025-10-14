package com.capstore.capstore.controller;

import com.capstore.capstore.model.mongodb.FileMetadata;
import com.capstore.capstore.model.neo4j.Capsule;
import com.capstore.capstore.model.neo4j.PendingAccess;
import com.capstore.capstore.service.AccessControlService;
import com.capstore.capstore.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/capsules")
@RequiredArgsConstructor
public class CapsuleController {

    private final AccessControlService accessControlService;
    private final StorageService storageService;
    // Note: Inject CapsuleRepository directly for fast existence check on deletion
    // private final CapsuleRepository capsuleRepository;


    // ===============================================
    // 1. CAPSULE MANAGEMENT (Creator Rights)
    // ===============================================

    @PostMapping("/create")
    public ResponseEntity<Capsule> createCapsule(
            @RequestParam String title,
            @RequestParam(required = false) String description,
            Principal principal) {

        String creatorUsername = principal.getName();
        Capsule newCapsule = accessControlService.createCapsule(title, description, creatorUsername);
        return ResponseEntity.status(HttpStatus.CREATED).body(newCapsule);
    }

    @DeleteMapping("/{capsuleId}")
    public ResponseEntity<String> deleteCapsule(@PathVariable Long capsuleId, Principal principal) {
        try {
            accessControlService.deleteCapsule(capsuleId, principal.getName());
            return ResponseEntity.ok("CAPSULE_DELETED_SUCCESS");
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: Deletion denied. Only the original creator can delete this capsule.");
        } catch (RuntimeException e) {
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: Capsule is already deleted or never existed.");
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error deleting capsule.");
        }
    }

    // ===============================================
    // 2. INVITATION & APPROVAL WORKFLOW
    // ===============================================

    @GetMapping("/invite/{shareToken}")
    public ResponseEntity<String> requestAccess(@PathVariable String shareToken, Principal principal) {
        String requestingUsername = principal.getName();

        String status = accessControlService.requestAccessByToken(requestingUsername, shareToken);

        switch (status) {
            case "ERROR_INVALID_TOKEN":
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: Invalid or expired sharing token.");
            case "STATUS_ALREADY_HAS_ACCESS":
                return ResponseEntity.ok("Success: You already have access to this capsule.");
            case "STATUS_REQUEST_PENDING":
                return ResponseEntity.status(HttpStatus.ACCEPTED).body("Status: Your request has already been submitted and is pending creator approval.");
            case "STATUS_REQUEST_SUBMITTED":
                return ResponseEntity.status(HttpStatus.CREATED).body("Success: Access request submitted to the creator for approval.");
            default:
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Unknown error during request submission.");
        }
    }

    @GetMapping("/{capsuleId}/pending-requests")
    public ResponseEntity<List<PendingAccess>> getPendingRequests(@PathVariable Long capsuleId, Principal principal) {
        try {
            List<PendingAccess> requests = accessControlService.listPendingRequests(principal.getName(), capsuleId);
            return ResponseEntity.ok(requests);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        } catch (RuntimeException e) {
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(List.of());
        }
    }

    @PostMapping("/approve/{pendingAccessId}")
    public ResponseEntity<String> approveAccess(@PathVariable Long pendingAccessId, Principal principal) {
        try {
            accessControlService.approveAccess(pendingAccessId, principal.getName());
            return ResponseEntity.ok("ACCESS_GRANTED");
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Approval failed: " + e.getMessage());
        }
    }

    // Endpoint: List all users who have access to the capsule
    @GetMapping("/{capsuleId}/users-with-access")
    public ResponseEntity<List<String>> listAccessors(@PathVariable Long capsuleId, Principal principal) {
        try {
            List<String> accessors = accessControlService.listUsersWithAccess(capsuleId, principal.getName());
            return ResponseEntity.ok(accessors);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }


    // ===============================================
    // 3. FILE I/O
    // ===============================================

    @PostMapping("/{capsuleId}/upload")
    public ResponseEntity<FileMetadata> uploadImage(@PathVariable Long capsuleId,
                                                    @RequestParam("file") MultipartFile file,
                                                    Principal principal) {
        String username = principal.getName();
        if (!accessControlService.userHasWriteAccess(username, capsuleId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        FileMetadata metadata = storageService.store(file, capsuleId);
        return ResponseEntity.status(HttpStatus.CREATED).body(metadata);
    }

    @GetMapping("/download/{fileId}")
    public ResponseEntity<Resource> downloadImage(@PathVariable String fileId, Principal principal) {
        String username = principal.getName();

        FileMetadata metadata = storageService.getMetadata(fileId);
        if (metadata == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }

        // This check requires fetching the capsule, but since the metadata is stored,
        // we check authorization (which is based on the relationship).

        // Fallback: Check if the user has READ access to the capsule ID stored in metadata
        if (!accessControlService.userHasReadAccess(username, metadata.getCapsuleId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // If the capsule existed for the relationship check, proceed to download
        Resource resource = storageService.loadFileAsResource(metadata.getFilePath());

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + metadata.getOriginalFileName() + "\"")
                .body(resource);
    }
}