package com.assetverification.notification;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Binds the notification.* YAML properties to a strongly-typed bean.
 */
@Configuration
@ConfigurationProperties(prefix = "notification")
public class NotificationConfig {

    private String fromAddress;
    private String queueName = "email:queue";
    private String dlqName = "email:dlq";
    private int maxRetries = 3;
    private int workerPollSeconds = 2;

    public String getFromAddress() { return fromAddress; }
    public void setFromAddress(String fromAddress) { this.fromAddress = fromAddress; }

    public String getQueueName() { return queueName; }
    public void setQueueName(String queueName) { this.queueName = queueName; }

    public String getDlqName() { return dlqName; }
    public void setDlqName(String dlqName) { this.dlqName = dlqName; }

    public int getMaxRetries() { return maxRetries; }
    public void setMaxRetries(int maxRetries) { this.maxRetries = maxRetries; }

    public int getWorkerPollSeconds() { return workerPollSeconds; }
    public void setWorkerPollSeconds(int workerPollSeconds) { this.workerPollSeconds = workerPollSeconds; }
}
