package com.capstore.capstore.model.neo4j;

import org.springframework.data.neo4j.core.schema.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

@Node("Capsule")
@Data
@NoArgsConstructor
public class Capsule {
    @Id @GeneratedValue private Long id;
    private String name;

    // Unique token used for invitation/sharing
    private String shareToken = UUID.randomUUID().toString();
}