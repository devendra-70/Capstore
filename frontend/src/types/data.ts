export interface Capsule {
    id: number;
    title: string;
    description: string;
    shareToken: string;
    creatorId: number;
}

export interface FileMetadata {
    id: string;
    originalFileName: string;
    fileSize: number;
    uploadedAt: string;
    contentType: string;
}

export interface UserAccess {
    username: string;
    isCreator: boolean;
}

export interface PendingAccess {
    id: number;
    requestingUsername: string;
    requestedAt: string;
}