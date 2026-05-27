package com.assetverification.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.redisson.api.RBlockingDeque;
import org.redisson.api.RedissonClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/**
 * Background worker (consumer) that continuously polls the Redis email queue
 * and sends emails via SMTP. Implements retry with exponential backoff and
 * dead-letter queue for permanently failed messages.
 *
 * Lifecycle:
 * 1. @PostConstruct starts a daemon thread that BLPops from the queue
 * 2. Each message is deserialized, rendered as HTML, and sent via JavaMailSender
 * 3. On SMTP failure: retry up to maxRetries with exponential backoff
 * 4. After maxRetries: move to dead-letter queue
 * 5. @PreDestroy signals the thread to stop gracefully
 */
@Component
public class EmailWorker {

    private static final Logger log = LoggerFactory.getLogger(EmailWorker.class);

    private final RedissonClient redissonClient;
    private final JavaMailSender mailSender;
    private final EmailTemplateService templateService;
    private final NotificationProducer producer;
    private final NotificationConfig config;
    private final ObjectMapper objectMapper;

    private volatile boolean running = true;
    private Thread workerThread;

    public EmailWorker(RedissonClient redissonClient, JavaMailSender mailSender,
                       EmailTemplateService templateService, NotificationProducer producer,
                       NotificationConfig config) {
        this.redissonClient = redissonClient;
        this.mailSender = mailSender;
        this.templateService = templateService;
        this.producer = producer;
        this.config = config;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
    }

    @PostConstruct
    public void start() {
        workerThread = new Thread(this::pollLoop, "email-worker");
        workerThread.setDaemon(true);
        workerThread.start();
        log.info("EmailWorker started — polling queue '{}'", config.getQueueName());
    }

    @PreDestroy
    public void stop() {
        running = false;
        if (workerThread != null) {
            workerThread.interrupt();
            log.info("EmailWorker shutdown initiated");
        }
    }

    /**
     * Main poll loop — blocks on the Redis queue waiting for messages.
     */
    private void pollLoop() {
        RBlockingDeque<String> queue = redissonClient.getBlockingDeque(config.getQueueName());

        while (running) {
            try {
                // Block for up to workerPollSeconds waiting for a message
                String json = queue.poll(config.getWorkerPollSeconds(), TimeUnit.SECONDS);
                if (json == null) {
                    continue; // Timeout — loop back and check `running`
                }

                EmailEvent event = objectMapper.readValue(json, EmailEvent.class);
                processEvent(event);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.info("EmailWorker interrupted — shutting down");
                break;
            } catch (Exception e) {
                log.error("Error in email worker poll loop: {}", e.getMessage(), e);
                // Brief pause before retrying to avoid tight error loops
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }

        log.info("EmailWorker stopped");
    }

    /**
     * Process a single email event: render template → send via SMTP.
     */
    private void processEvent(EmailEvent event) {
        log.info("Processing email event [{}] → {} (attempt #{}, id={})",
                event.getType(), event.getRecipientEmail(), event.getRetryCount() + 1, event.getId());

        try {
            String htmlBody = templateService.renderTemplate(event);
            sendEmail(event, htmlBody);
            log.info("Email sent successfully [{}] → {} (id={})",
                    event.getType(), event.getRecipientEmail(), event.getId());
        } catch (Exception e) {
            log.error("Failed to send email [{}] → {} (attempt #{}, id={}): {}",
                    event.getType(), event.getRecipientEmail(),
                    event.getRetryCount() + 1, event.getId(), e.getMessage());
            handleFailure(event);
        }
    }

    /**
     * Send an HTML email via Spring's JavaMailSender.
     */
    private void sendEmail(EmailEvent event, String htmlBody) throws MessagingException {
        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
        helper.setFrom(config.getFromAddress());
        helper.setTo(event.getRecipientEmail());
        helper.setSubject(event.getSubject());
        helper.setText(htmlBody, true); // true = HTML
        mailSender.send(message);
    }

    /**
     * Handle a failed send: retry if under limit, else move to DLQ.
     */
    private void handleFailure(EmailEvent event) {
        if (event.getRetryCount() < config.getMaxRetries() - 1) {
            // Exponential backoff: 2^retry * 1000ms (1s, 2s, 4s)
            long backoffMs = (long) Math.pow(2, event.getRetryCount()) * 1000;
            log.info("Scheduling retry #{} in {}ms for event {}",
                    event.getRetryCount() + 1, backoffMs, event.getId());
            try {
                Thread.sleep(backoffMs);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
            }
            producer.requeue(event);
        } else {
            producer.moveToDlq(event);
        }
    }
}
