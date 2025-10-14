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

    private String title;
    private String description;

    private String shareToken = UUID.randomUUID().toString();
    private Long creatorId;
}