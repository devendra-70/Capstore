package com.capstore.capstore.repository.neo4j;

import com.capstore.capstore.model.neo4j.PendingAccess;
import org.springframework.data.neo4j.repository.Neo4jRepository;

import java.util.List;
import java.util.Optional;

public interface PendingAccessRepository extends Neo4jRepository<PendingAccess, Long> {

    List<PendingAccess> findByCapsuleId(Long capsuleId);

    Optional<PendingAccess> findByCapsuleIdAndRequestingUsername(Long capsuleId, String requestingUsername);
}