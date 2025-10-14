package com.capstore.capstore.service;

import com.capstore.capstore.model.neo4j.*;
import com.capstore.capstore.repository.neo4j.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AccessControlService {

    private final UserRepository userRepository;
    private final CapsuleRepository capsuleRepository;
    private final PendingAccessRepository pendingAccessRepository;

    // --- Core Access Checks ---
    public boolean userHasReadAccess(String username, Long capsuleId) {
        return userRepository.userHasReadAccess(username, capsuleId);
    }

    public boolean userHasWriteAccess(String username, Long capsuleId) {
        return userRepository.userHasWriteAccess(username, capsuleId);
    }

    // --- Capsule Management ---
    @Transactional
    public Capsule createCapsule(String title, String description, String creatorUsername) {
        User creator = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new UsernameNotFoundException("Creator user not found."));

        Capsule capsule = new Capsule();
        capsule.setTitle(title);
        capsule.setDescription(description);
        capsule.setCreatorId(creator.getId()); // Store creator's ID
        capsule = capsuleRepository.save(capsule);

        AccessRelation relation = new AccessRelation();
        relation.setCapsule(capsule);
        relation.setCanRead(true);
        relation.setCanWrite(true);

        creator.getAccessRelations().add(relation);
        userRepository.save(creator);

        return capsule;
    }

    @Transactional
    public void deleteCapsule(Long capsuleId, String removerUsername) {
        Capsule capsule = capsuleRepository.findById(capsuleId)
                .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));

        User remover = userRepository.findByUsername(removerUsername)
                .orElseThrow(() -> new UsernameNotFoundException("User not found."));

        // Enforce Creator-Only Deletion
        if (!capsule.getCreatorId().equals(remover.getId())) {
            throw new SecurityException("DELETION_DENIED_NOT_CREATOR");
        }

        capsuleRepository.deleteById(capsuleId);
    }

    // --- FIX FOR COMPILATION: Re-add the share token getter ---
    public String getCapsuleShareToken(Long capsuleId, String ownerUsername) {
        // Only the owner (user with WRITE access) can retrieve the share link.
        if (!userHasWriteAccess(ownerUsername, capsuleId)) {
            throw new SecurityException("FORBIDDEN_NO_WRITE_ACCESS");
        }

        return capsuleRepository.findById(capsuleId)
                .map(Capsule::getShareToken)
                .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));
    }
    // ----------------------------------------------------------

    // 1. USER ACTION: Request Access
    @Transactional
    public String requestAccessByToken(String requestingUsername, String shareToken) {
        Optional<Capsule> capsuleOpt = capsuleRepository.findByShareToken(shareToken);

        if (capsuleOpt.isEmpty()) {
            return "ERROR_INVALID_TOKEN";
        }
        Capsule capsule = capsuleOpt.get();

        // Check 1: Already has access?
        boolean alreadyHasFinalAccess = userRepository.userHasReadAccess(requestingUsername, capsule.getId());
        if (alreadyHasFinalAccess) {
            return "STATUS_ALREADY_HAS_ACCESS";
        }

        // Check 2: Already requested?
        if (pendingAccessRepository.findByCapsuleIdAndRequestingUsername(capsule.getId(), requestingUsername).isPresent()) {
            return "STATUS_REQUEST_PENDING";
        }

        // CREATE PENDING ACCESS NODE
        PendingAccess request = new PendingAccess();
        request.setCapsuleId(capsule.getId());
        request.setRequestingUsername(requestingUsername);
        pendingAccessRepository.save(request);

        return "STATUS_REQUEST_SUBMITTED";
    }

    // 2. CREATOR ACTION: Approve Request
    @Transactional
    public boolean approveAccess(Long pendingAccessId, String creatorUsername) {
        PendingAccess pendingAccess = pendingAccessRepository.findById(pendingAccessId)
                .orElseThrow(() -> new RuntimeException("PENDING_REQUEST_NOT_FOUND"));

        Capsule capsule = capsuleRepository.findById(pendingAccess.getCapsuleId())
                .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));

        User user = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new UsernameNotFoundException("Creator not found."));

        if (!capsule.getCreatorId().equals(user.getId())) {
            throw new SecurityException("FORBIDDEN_NOT_CREATOR");
        }

        User targetUser = userRepository.findByUsername(pendingAccess.getRequestingUsername())
                .orElseThrow(() -> new UsernameNotFoundException("Target user not found."));

        AccessRelation relation = new AccessRelation();
        relation.setCapsule(capsule);
        relation.setCanRead(true);
        relation.setCanWrite(true);

        targetUser.getAccessRelations().add(relation);
        userRepository.save(targetUser);

        pendingAccessRepository.delete(pendingAccess);
        return true;
    }

    // --- NEW: Revoke Access Functionality ---
    @Transactional
    public boolean revokeAccess(Long capsuleId, String targetUsername, String creatorUsername) {
        Capsule capsule = capsuleRepository.findById(capsuleId)
                .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));

        // Authorization Check 1: Must be the creator to revoke access
        User creator = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new UsernameNotFoundException("Creator not found."));

        if (!capsule.getCreatorId().equals(creator.getId())) {
            throw new SecurityException("REVOKE_DENIED_NOT_CREATOR");
        }

        // Authorization Check 2: Find the target user and the relationship
        User targetUser = userRepository.findByUsername(targetUsername)
                .orElseThrow(() -> new RuntimeException("TARGET_USER_NOT_FOUND"));

        // Find the specific access relationship and delete it
        boolean removed = targetUser.getAccessRelations().removeIf(
                ar -> ar.getCapsule().getId().equals(capsuleId)
        );

        if (removed) {
            userRepository.save(targetUser);
            return true;
        } else {
            return false;
        }
    }

    // --- Utility methods to list requests/users ---
    public List<PendingAccess> listPendingRequests(String creatorUsername, Long capsuleId) {
        Capsule capsule = capsuleRepository.findById(capsuleId)
                .orElseThrow(() -> new RuntimeException("CAPSULE_NOT_FOUND"));

        User user = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new UsernameNotFoundException("Creator not found."));

        if (!capsule.getCreatorId().equals(user.getId())) {
            throw new SecurityException("FORBIDDEN_NOT_CREATOR");
        }

        return pendingAccessRepository.findByCapsuleId(capsuleId);
    }

    public List<String> listUsersWithAccess(Long capsuleId, String requestingUsername) {
        if (!userHasReadAccess(requestingUsername, capsuleId)) {
            throw new SecurityException("FORBIDDEN_NO_READ_ACCESS");
        }
        return userRepository.findUsernamesWithAccessToCapsule(capsuleId);
    }
}