package com.capstore.capstore.service;

import com.capstore.capstore.model.neo4j.*;
import com.capstore.capstore.repository.neo4j.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AccessControlService {

    private final UserRepository userRepository;
    private final CapsuleRepository capsuleRepository;

    // --- Core Access Checks ---
    public boolean userHasReadAccess(String username, Long capsuleId) {
        return userRepository.userHasReadAccess(username, capsuleId);
    }

    public boolean userHasWriteAccess(String username, Long capsuleId) {
        return userRepository.userHasWriteAccess(username, capsuleId);
    }

    // --- Capsule Management ---
    @Transactional
    public Capsule createCapsule(String capsuleName, String creatorUsername) {
        // 1. Create the Capsule node (includes generation of shareToken)
        Capsule capsule = new Capsule();
        capsule.setName(capsuleName);
        capsule = capsuleRepository.save(capsule);

        // 2. Find the creator User
        User creator = userRepository.findByUsername(creatorUsername)
                .orElseThrow(() -> new RuntimeException("Creator user not found: " + creatorUsername));

        // 3. Grant the creator FULL R/W access (They are the admin/owner)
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
        // Enforce the "creator only" rule by checking WRITE access
        if (!userHasWriteAccess(removerUsername, capsuleId)) {
            throw new SecurityException("User does not have admin/write rights to delete this capsule.");
        }

        // In a real app, call StorageService.cleanupFilesForCapsule(capsuleId) here.

        capsuleRepository.deleteById(capsuleId);
    }

    // --- Share Link / Invitation ---
    public String getCapsuleShareToken(Long capsuleId, String ownerUsername) {
        // Only the owner (user with WRITE access) can retrieve the share link.
        if (!userHasWriteAccess(ownerUsername, capsuleId)) {
            throw new SecurityException("User is not authorized to retrieve the share link for this capsule.");
        }

        return capsuleRepository.findById(capsuleId)
                .map(Capsule::getShareToken)
                .orElseThrow(() -> new RuntimeException("Capsule not found."));
    }

    @Transactional
    public boolean assignAccessByToken(String targetUsername, String shareToken) {
        // 1. Find Capsule by Share Token
        Optional<Capsule> capsuleOpt = capsuleRepository.findByShareToken(shareToken);
        if (capsuleOpt.isEmpty()) {
            return false; // Invalid token
        }
        Capsule capsule = capsuleOpt.get();

        // 2. Find the target User (assumes user is already registered/logged in)
        User targetUser = userRepository.findByUsername(targetUsername)
                .orElseThrow(() -> new RuntimeException("Target user not found."));

        // 3. Prevent duplicate access relations (simple check)
        boolean alreadyHasAccess = targetUser.getAccessRelations().stream()
                .anyMatch(ar -> ar.getCapsule().getId().equals(capsule.getId()));

        if (alreadyHasAccess) {
            return true;
        }

        // 4. Grant R/W access to the invited user
        AccessRelation relation = new AccessRelation();
        relation.setCapsule(capsule);
        relation.setCanRead(true);
        relation.setCanWrite(true); // Grant full R/W by default upon invitation

        targetUser.getAccessRelations().add(relation);
        userRepository.save(targetUser);

        return true;
    }
}