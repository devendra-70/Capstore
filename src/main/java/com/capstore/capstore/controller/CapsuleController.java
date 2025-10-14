package com.capstore.capstore.controller;

import com.capstore.capstore.model.mongodb.FileMetadata;
import com.capstore.capstore.model.neo4j.Capsule;
import com.capstore.capstore.service.AccessControlService;
import com.capstore.capstore.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.view.RedirectView;
import java.security.Principal;

@RestController
@RequestMapping("/api/capsules")
@RequiredArgsConstructor
public class CapsuleController {

    private final AccessControlService accessControlService;
    private final StorageService storageService;

    // ===============================================
    // 1. CAPSULE MANAGEMENT (Creator Rights)
    // ===============================================

    // Endpoint: Create a new capsule (User must be logged in via HTTP Basic)
    @PostMapping("/create")
    public ResponseEntity<Capsule> createCapsule(@RequestParam String capsuleName, Principal principal) {
        String creatorUsername = principal.getName();
        Capsule newCapsule = accessControlService.createCapsule(capsuleName, creatorUsername);
        return ResponseEntity.status(HttpStatus.CREATED).body(newCapsule);
    }

    // Endpoint: Get the unique share link (Only for the creator/owner - requires WRITE access)
    @GetMapping("/{capsuleId}/share-link")
    public ResponseEntity<String> getShareLink(@PathVariable Long capsuleId, Principal principal) {
        try {
            String token = accessControlService.getCapsuleShareToken(capsuleId, principal.getName());
            String shareUrl = "http://localhost:8080/api/capsules/invite/" + token;

            return ResponseEntity.ok(shareUrl);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(e.getMessage());
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Endpoint: Delete capsule (Only for the creator/owner - requires WRITE access)
    @DeleteMapping("/{capsuleId}")
    public ResponseEntity<Void> deleteCapsule(@PathVariable Long capsuleId, Principal principal) {
        try {
            accessControlService.deleteCapsule(capsuleId, principal.getName());
            return ResponseEntity.noContent().build();
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }


    // ===============================================
    // 2. INVITATION (User Access)
    // ===============================================

    // Endpoint: Process the unique share link (Publicly accessible, but user must be logged in)
    @GetMapping("/invite/{shareToken}")
    public RedirectView processShareLink(@PathVariable String shareToken, Principal principal) {
        String invitedUsername = principal.getName();

        boolean success = accessControlService.assignAccessByToken(invitedUsername, shareToken);

        if (success) {
            return new RedirectView("/success?message=access_granted");
        } else {
            return new RedirectView("/error?code=invalid_token");
        }
    }

    // ===============================================
    // 3. FILE I/O (Read/Write Access)
    // ===============================================

    // Endpoint: Upload image (Requires WRITE access to capsule)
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

    // Endpoint: Download image (Requires READ access to capsule)
    @GetMapping("/download/{fileId}")
    public ResponseEntity<Resource> downloadImage(@PathVariable String fileId, Principal principal) {

        String username = principal.getName();

        FileMetadata metadata = storageService.getMetadata(fileId);
        if (metadata == null) {
            return ResponseEntity.notFound().build();
        }

        if (!accessControlService.userHasReadAccess(username, metadata.getCapsuleId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Resource resource = storageService.loadFileAsResource(metadata.getFilePath());

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + metadata.getOriginalFileName() + "\"")
                .body(resource);
    }
}