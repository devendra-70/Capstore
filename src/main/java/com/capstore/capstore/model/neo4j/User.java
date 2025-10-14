package com.capstore.capstore.model.neo4j;

import org.springframework.data.neo4j.core.schema.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.HashSet;
import java.util.Set;

@Node("User")
@Data
@NoArgsConstructor
public class User {
    @Id @GeneratedValue private Long id;
    @Property("username") private String username;
    private String password; // Stored hashed password

    @Relationship(type = "HAS_ACCESS_TO")
    private Set<AccessRelation> accessRelations = new HashSet<>();
}