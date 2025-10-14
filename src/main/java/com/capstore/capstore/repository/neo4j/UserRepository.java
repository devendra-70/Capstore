package com.capstore.capstore.repository.neo4j;

import com.capstore.capstore.model.neo4j.User;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import java.util.Optional;

public interface UserRepository extends Neo4jRepository<User, Long> {

    // Used by CustomUserDetailsService for login
    Optional<User> findByUsername(String username);

    // Used by AccessControlService for permission check
    @Query("MATCH (u:User {username: $username})-[a:HAS_ACCESS_TO]->(c:Capsule) " +
            "WHERE ID(c) = $capsuleId AND a.canWrite = true " +
            "RETURN count(u) > 0")
    boolean userHasWriteAccess(String username, Long capsuleId);

    // Used by AccessControlService for permission check
    @Query("MATCH (u:User {username: $username})-[a:HAS_ACCESS_TO]->(c:Capsule) " +
            "WHERE ID(c) = $capsuleId AND a.canRead = true " +
            "RETURN count(u) > 0")
    boolean userHasReadAccess(String username, Long capsuleId);
}