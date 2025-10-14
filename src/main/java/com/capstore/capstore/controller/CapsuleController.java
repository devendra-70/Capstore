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
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/capsules")
@RequiredArgsConstructor
public class CapsuleController {

    private final AccessControlService accessControlService;
    private final StorageService storageService;
    private final com.capstore.capstore.repository.neo4j.CapsuleRepository capsuleRepository;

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

    @GetMapping("/{capsuleId}/share-link")
    public ResponseEntity<String> getShareLink(@PathVariable Long capsuleId, Principal principal) {
        try {
            String token = accessControlService.getCapsuleShareToken(capsuleId, principal.getName());
            String shareUrl = "http://localhost:8080/api/capsules/invite/" + token;

            return ResponseEntity.ok(shareUrl);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: " + e.getMessage());
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // NEW REQUIRED ENDPOINT: LIST ALL ACCESSIBLE CAPSULES (HOME PAGE)
    @GetMapping("/list-accesses")
    public ResponseEntity<List<Capsule>> listAllCapsules(Principal principal) {
        String username = principal.getName();
        List<Capsule> accessibleCapsules = capsuleRepository.findCapsulesByUsername(username);
        return ResponseEntity.ok(accessibleCapsules);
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
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) { return ResponseEntity.notFound().build(); }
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
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: The specified capsule was not found."); }
            if (e.getMessage().equals("TARGET_USER_NOT_FOUND")) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: The target user was not found."); }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("An unexpected error occurred during revocation.");
        }
    }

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
    // Inside CapsuleController.java
    @GetMapping("/{capsuleId}")
    public ResponseEntity<Capsule> getCapsuleDetails(@PathVariable Long capsuleId, Principal principal) {
        // We can rely on the list_accesses check later, but for security, check if user has ANY access
        if (!accessControlService.userHasReadAccess(principal.getName(), capsuleId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        Capsule capsule = capsuleRepository.findById(capsuleId).orElse(null);
        if (capsule == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(capsule);
    }


    // ===============================================
    // 3. FILE I/O
    // ===============================================

    // NEW REQUIRED ENDPOINT: LIST FILE METADATA FOR CAPSULE DETAIL PAGE
    @GetMapping("/{capsuleId}/files-metadata")
    public ResponseEntity<List<FileMetadata>> listFileMetadata(@PathVariable Long capsuleId, Principal principal) {
        try {
            List<FileMetadata> metadata = accessControlService.getFileMetadataByCapsule(capsuleId, principal.getName());
            return ResponseEntity.ok(metadata);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        } catch (RuntimeException e) {
            if (e.getMessage().equals("CAPSULE_NOT_FOUND")) { return ResponseEntity.notFound().build(); }
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(List.of());
        }
    }

    @PostMapping("/{capsuleId}/upload")
    public ResponseEntity<List<FileMetadata>> uploadImage(
            @PathVariable Long capsuleId,
            @RequestParam("file") List<MultipartFile> files,
            Principal principal) {

        String username = principal.getName();
        if (!accessControlService.userHasWriteAccess(username, capsuleId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        List<FileMetadata> metadataList = storageService.store(files, capsuleId);

        if (metadataList.isEmpty()) { return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(List.of()); }

        return ResponseEntity.status(HttpStatus.CREATED).body(metadataList);
    }

    @DeleteMapping("/delete-image/{fileId}")
    public ResponseEntity<String> deleteImage(@PathVariable String fileId, Principal principal) {
        FileMetadata metadata = storageService.getMetadata(fileId);
        if (metadata == null) { return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Error: File metadata not found."); }

        String username = principal.getName();
        if (!accessControlService.userHasWriteAccess(username, metadata.getCapsuleId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Error: You do not have write permission for this capsule.");
        }

        boolean success = storageService.deleteSingleImage(fileId);

        if (success) { return ResponseEntity.ok("IMAGE_DELETED_SUCCESS"); }
        else { return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error deleting file."); }
    }

    @GetMapping("/download/{fileId}")
    public ResponseEntity<Resource> downloadImage(@PathVariable String fileId, Principal principal) {
        String username = principal.getName();

        FileMetadata metadata = storageService.getMetadata(fileId);
        if (metadata == null) { return ResponseEntity.status(HttpStatus.NOT_FOUND).build(); }

        if (!accessControlService.userHasReadAccess(username, metadata.getCapsuleId())) {
            try {
                accessControlService.listPendingRequests(username, metadata.getCapsuleId());
            } catch (RuntimeException e) {
                if (e.getMessage().equals("CAPSULE_NOT_FOUND")) { return ResponseEntity.status(HttpStatus.GONE).body(null); }
            }
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Resource resource = storageService.loadFileAsResource(metadata.getFilePath());

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + metadata.getOriginalFileName() + "\"")
                .body(resource);
    }

    @GetMapping("/{capsuleId}/download-zip")
    public void downloadCapsuleZip(
            @PathVariable Long capsuleId,
            Principal principal,
            HttpServletResponse response) throws IOException {

        String username = principal.getName();

        if (!accessControlService.userHasReadAccess(username, capsuleId)) {
            response.sendError(HttpStatus.FORBIDDEN.value(), "Error: Forbidden. You do not have read access to this capsule.");
            return;
        }

        Capsule capsule;
        try {
            capsule = capsuleRepository.findById(capsuleId)
                    .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));
        } catch (RuntimeException e) {
            response.sendError(HttpStatus.NOT_FOUND.value(), "Error: Capsule not found or deleted.");
            return;
        }

        String zipFilename = capsule.getTitle().replaceAll("\\s+", "_") + "_Capsule.zip";

        response.setContentType("application/zip");
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + zipFilename + "\"");

        try {
            storageService.zipCapsuleFiles(capsuleId, response.getOutputStream());
            response.getOutputStream().flush();
        } catch (Exception e) {
            System.err.println("Error zipping and streaming files for Capsule ID " + capsuleId + ": " + e.getMessage());
            response.sendError(HttpStatus.INTERNAL_SERVER_ERROR.value(), "Error generating zip file.");
        }
    }
}