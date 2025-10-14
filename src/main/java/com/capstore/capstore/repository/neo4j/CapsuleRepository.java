package com.capstore.capstore.repository.neo4j;

import com.capstore.capstore.model.neo4j.Capsule;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import java.util.Optional;

public interface CapsuleRepository extends Neo4jRepository<Capsule, Long> {

    Optional<Capsule> findByShareToken(String shareToken);
}