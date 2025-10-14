package com.capstore.capstore.model.dto;

import com.capstore.capstore.model.neo4j.PendingAccess;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PendingRequestDTO {
    private Long id;
    private String username;

    public PendingRequestDTO(PendingAccess pendingAccess) {
        this.id = pendingAccess.getId();
        // FIX: Changed from the non-existent getUser().getUsername() to getRequestingUsername()
        this.username = pendingAccess.getRequestingUsername();
    }
}