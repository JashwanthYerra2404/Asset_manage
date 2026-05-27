package com.assetverification.notification;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Serializable email event DTO that gets pushed into the Redis queue.
 * Contains all data needed to render and send a single email.
 */
public class EmailEvent implements Serializable {

    private static final long serialVersionUID = 1L;

    private String id;
    private NotificationType type;
    private String recipientEmail;
    private String recipientName;
    private String subject;
    private Map<String, String> templateData;
    private int retryCount;
    private LocalDateTime createdAt;

    public EmailEvent() {
        this.id = UUID.randomUUID().toString();
        this.templateData = new HashMap<>();
        this.retryCount = 0;
        this.createdAt = LocalDateTime.now();
    }

    public EmailEvent(NotificationType type, String recipientEmail, String recipientName,
                      String subject, Map<String, String> templateData) {
        this();
        this.type = type;
        this.recipientEmail = recipientEmail;
        this.recipientName = recipientName;
        this.subject = subject;
        if (templateData != null) {
            this.templateData = templateData;
        }
    }

    // --- Getters & Setters ---
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public NotificationType getType() { return type; }
    public void setType(NotificationType type) { this.type = type; }

    public String getRecipientEmail() { return recipientEmail; }
    public void setRecipientEmail(String recipientEmail) { this.recipientEmail = recipientEmail; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }

    public Map<String, String> getTemplateData() { return templateData; }
    public void setTemplateData(Map<String, String> templateData) { this.templateData = templateData; }

    public int getRetryCount() { return retryCount; }
    public void setRetryCount(int retryCount) { this.retryCount = retryCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    @Override
    public String toString() {
        return "EmailEvent{" +
                "id='" + id + '\'' +
                ", type=" + type +
                ", recipientEmail='" + recipientEmail + '\'' +
                ", subject='" + subject + '\'' +
                ", retryCount=" + retryCount +
                '}';
    }
}
