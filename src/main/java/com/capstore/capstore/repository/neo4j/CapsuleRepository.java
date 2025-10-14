package com.capstore.capstore.repository.neo4j;

import com.capstore.capstore.model.neo4j.Capsule;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import java.util.List;
import java.util.Optional;

public interface CapsuleRepository extends Neo4jRepository<Capsule, Long> {

    Optional<Capsule> findByShareToken(String shareToken);

    /**
     * Finds all Capsules a user has access to (used by the dashboard).
     */
    @Query("MATCH (u:User {username: $username})-[a:HAS_ACCESS_TO]->(c:Capsule) RETURN c")
    List<Capsule> findCapsulesByUsername(String username);
}