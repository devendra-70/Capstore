package com.capstore.capstore.model.neo4j;

import org.springframework.data.neo4j.core.schema.*;
import lombok.Data;
import lombok.NoArgsConstructor;

@RelationshipProperties
@Data
@NoArgsConstructor
public class AccessRelation {
    @Id @GeneratedValue private Long id;

    @TargetNode private Capsule capsule;

    private boolean canRead;
    private boolean canWrite;
}