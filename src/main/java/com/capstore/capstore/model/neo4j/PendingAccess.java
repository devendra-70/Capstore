package com.capstore.capstore.model.neo4j;

import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Node("PENDING_ACCESS")
@Data
@NoArgsConstructor
public class PendingAccess {
    @Id @GeneratedValue private Long id;

    private Long capsuleId;
    private String requestingUsername;
    private LocalDateTime requestedAt = LocalDateTime.now();
}