package com.assetverification.notification;

/**
 * Enum representing the 7 types of email notifications
 * sent during the asset verification lifecycle.
 */
public enum NotificationType {
    /** Cycle started by coordinator → sent to all assigned verifiers */
    CYCLE_STARTED,

    /** All verifiers completed verification → sent to custodians of the department */
    ALL_VERIFIED,

    /** Custodian approved the verification → sent to the coordinator (cycle creator) */
    CUSTODIAN_APPROVED,

    /** Coordinator forwarded cycle to HOD → sent to department HOD */
    FORWARDED_TO_HOD,

    /** HOD approved and forwarded to admin → sent to all admins */
    HOD_APPROVED,

    /** Asset transfer request raised → sent to all admins */
    TRANSFER_REQUEST_RAISED,

    /** Admin requested inventory certificate → sent to the custodian */
    CERTIFICATE_REQUESTED
}
