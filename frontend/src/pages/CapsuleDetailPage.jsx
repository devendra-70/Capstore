import React from 'react';
import { useParams } from 'react-router-dom';

function CapsuleDetailPage() {
    const { capsuleId } = useParams();

    return (
        <div>
            <h2>Capsule Details</h2>
            <p>Viewing files for Capsule ID: {capsuleId}</p>
            {/* File list and upload logic will be added here later */}
        </div>
    );
}

export default CapsuleDetailPage;