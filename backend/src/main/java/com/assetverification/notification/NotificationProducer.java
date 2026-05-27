package com.assetverification.notification;

import com.assetverification.user.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.redisson.api.RBlockingDeque;
import org.redisson.api.RedissonClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Producer side of the email queue.
 * Serializes EmailEvent to JSON and pushes it onto the Redis blocking deque.
 * All methods return immediately — email sending happens asynchronously
 * in the EmailWorker consumer thread.
 */
@Component
public class NotificationProducer {

    private static final Logger log = LoggerFactory.getLogger(NotificationProducer.class);

    private final RedissonClient redissonClient;
    private final NotificationConfig config;
    private final ObjectMapper objectMapper;

    public NotificationProducer(RedissonClient redissonClient, NotificationConfig config) {
        this.redissonClient = redissonClient;
        this.config = config;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
    }

    /**
     * Enqueue a single email event.
     */
    public void send(NotificationType type, String email, String name,
                     String subject, Map<String, String> templateData) {
        if (email == null || email.isBlank()) {
            log.warn("Skipping notification [{}] — recipient email is null/blank for '{}'", type, name);
            return;
        }

        try {
            EmailEvent event = new EmailEvent(type, email, name, subject, templateData);
            String json = objectMapper.writeValueAsString(event);
            RBlockingDeque<String> queue = redissonClient.getBlockingDeque(config.getQueueName());
            queue.add(json);
            log.info("Enqueued email event [{}] → {} (id={})", type, email, event.getId());
        } catch (Exception e) {
            log.error("Failed to enqueue email event [{}] for {}: {}", type, email, e.getMessage(), e);
        }
    }

    /**
     * Enqueue email events for multiple recipients (e.g., all verifiers, all admins).
     * Skips users with null/blank emails.
     */
    public void sendToAll(NotificationType type, List<User> recipients,
                          String subject, Map<String, String> sharedData) {
        if (recipients == null || recipients.isEmpty()) {
            log.warn("No recipients for notification [{}] — skipping", type);
            return;
        }

        for (User user : recipients) {
            if (user.getEmail() == null || user.getEmail().isBlank()) {
                log.warn("Skipping notification [{}] for user '{}' (id={}) — no email configured",
                        type, user.getFullName(), user.getId());
                continue;
            }
            // Clone shared data and add recipient-specific fields
            Map<String, String> data = new HashMap<>(sharedData);
            data.put("recipientName", user.getFullName() != null ? user.getFullName() : user.getUsername());
            send(type, user.getEmail(), user.getFullName(), subject, data);
        }
    }

    /**
     * Re-enqueue a failed event for retry (called by EmailWorker).
     */
    void requeue(EmailEvent event) {
        try {
            event.setRetryCount(event.getRetryCount() + 1);
            String json = objectMapper.writeValueAsString(event);
            RBlockingDeque<String> queue = redissonClient.getBlockingDeque(config.getQueueName());
            queue.add(json);
            log.info("Re-enqueued email event (retry #{}) → {} (id={})",
                    event.getRetryCount(), event.getRecipientEmail(), event.getId());
        } catch (Exception e) {
            log.error("Failed to re-enqueue event {}: {}", event.getId(), e.getMessage(), e);
        }
    }

    /**
     * Move a permanently failed event to the dead-letter queue.
     */
    void moveToDlq(EmailEvent event) {
        try {
            String json = objectMapper.writeValueAsString(event);
            RBlockingDeque<String> dlq = redissonClient.getBlockingDeque(config.getDlqName());
            dlq.add(json);
            log.error("Moved email event to DLQ after {} retries → {} (id={})",
                    event.getRetryCount(), event.getRecipientEmail(), event.getId());
        } catch (Exception e) {
            log.error("Failed to move event {} to DLQ: {}", event.getId(), e.getMessage(), e);
        }
    }
}
