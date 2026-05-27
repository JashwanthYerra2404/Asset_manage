package com.assetverification.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.util.Map;

/**
 * Renders HTML email bodies from Thymeleaf templates.
 * Each NotificationType maps to a template file under resources/templates/email/.
 */
@Service
public class EmailTemplateService {

    private static final Logger log = LoggerFactory.getLogger(EmailTemplateService.class);
    private final TemplateEngine templateEngine;

    public EmailTemplateService(TemplateEngine templateEngine) {
        this.templateEngine = templateEngine;
    }

    /**
     * Render the HTML body for an email event.
     *
     * @param event the email event with type and template data
     * @return rendered HTML string
     */
    public String renderTemplate(EmailEvent event) {
        String templateName = resolveTemplateName(event.getType());
        Context context = new Context();

        // Inject all template data as Thymeleaf variables
        if (event.getTemplateData() != null) {
            for (Map.Entry<String, String> entry : event.getTemplateData().entrySet()) {
                context.setVariable(entry.getKey(), entry.getValue());
            }
        }
        // Always provide recipientName
        context.setVariable("recipientName",
                event.getRecipientName() != null ? event.getRecipientName() : "User");

        log.debug("Rendering template '{}' for event {}", templateName, event.getId());
        return templateEngine.process(templateName, context);
    }

    /**
     * Map NotificationType to the Thymeleaf template path (relative to templates/).
     */
    private String resolveTemplateName(NotificationType type) {
        return switch (type) {
            case CYCLE_STARTED -> "email/cycle-started";
            case ALL_VERIFIED -> "email/all-verified";
            case CUSTODIAN_APPROVED -> "email/custodian-approved";
            case FORWARDED_TO_HOD -> "email/forwarded-to-hod";
            case HOD_APPROVED -> "email/hod-approved";
            case TRANSFER_REQUEST_RAISED -> "email/transfer-request";
            case CERTIFICATE_REQUESTED -> "email/certificate-requested";
        };
    }
}
