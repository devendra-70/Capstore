package com.capstore.capstore.repository.neo4j;

import com.capstore.capstore.model.neo4j.User;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends Neo4jRepository<User, Long> {

    Optional<User> findByUsername(String username);

    @Query("MATCH (u:User {username: $username})-[a:HAS_ACCESS_TO]->(c:Capsule) " +
            "WHERE ID(c) = $capsuleId AND a.canWrite = true " +
            "RETURN count(u) > 0")
    boolean userHasWriteAccess(String username, Long capsuleId);

    @Query("MATCH (u:User {username: $username})-[a:HAS_ACCESS_TO]->(c:Capsule) " +
            "WHERE ID(c) = $capsuleId AND a.canRead = true " +
            "RETURN count(u) > 0")
    boolean userHasReadAccess(String username, Long capsuleId);

    @Query("MATCH (u:User)-[a:HAS_ACCESS_TO]->(c:Capsule) " +
            "WHERE ID(c) = $capsuleId " +
            "RETURN u.username")
    List<String> findUsernamesWithAccessToCapsule(Long capsuleId);
}