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
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: Only the original creator can delete this capsule.");
        } catch (RuntimeException e) {
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: Capsule is already deleted or never existed.");
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error deleting capsule.");
        }
    }

    // Endpoint: Get the unique share link (FIXED: Calls the now existing method)
    @GetMapping("/{capsuleId}/share-link")
    public ResponseEntity<String> getShareLink(@PathVariable Long capsuleId, Principal principal) {
        try {
            // This method now exists in the AccessControlService
            String token = accessControlService.getCapsuleShareToken(capsuleId, principal.getName());
            String shareUrl = "http://localhost:8080/api/capsules/invite/" + token;

            return ResponseEntity.ok(shareUrl);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: " + e.getMessage());
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }


    // ===============================================
    // 2. INVITATION & APPROVAL WORKFLOW
    // ===============================================

    // 2.1 USER ACTION: Request Access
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

    // 2.2 CREATOR ACTION: List Pending Requests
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

    // 2.3 CREATOR ACTION: Approve a Request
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

    // 2.4 CREATOR ACTION: Revoke Access
    @DeleteMapping("/{capsuleId}/revoke-access/{targetUsername}")
    public ResponseEntity<String> revokeAccess(
            @PathVariable Long capsuleId,
            @PathVariable String targetUsername,
            Principal principal) {

        String creatorUsername = principal.getName();

        try {
            boolean success = accessControlService.revokeAccess(capsuleId, targetUsername, creatorUsername);

            if (success) {
                return ResponseEntity.ok("SUCCESS_ACCESS_REVOKED");
            } else {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("ERROR: Access relationship was not found or already revoked.");
            }
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: Only the creator can revoke access.");
        } catch (RuntimeException e) {
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: The specified capsule was not found.");
            }
            if (e.getMessage().equals("TARGET_USER_NOT_FOUND")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: The target user was not found.");
            }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("An unexpected error occurred during revocation.");
        }
    }

    // 2.5 Utility: List users with access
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

        if (!accessControlService.userHasReadAccess(username, metadata.getCapsuleId())) {
            // Check if the denial is because the capsule was deleted
            try {
                accessControlService.listPendingRequests(username, metadata.getCapsuleId());
            } catch (RuntimeException e) {
                if (e.getMessage().equals("CAPSULE_NOT_FOUND")) {
                    return ResponseEntity.status(HttpStatus.GONE).body(null);
                }
            }

            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Resource resource = storageService.loadFileAsResource(metadata.getFilePath());

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + metadata.getOriginalFileName() + "\"")
                .body(resource);
    }
}