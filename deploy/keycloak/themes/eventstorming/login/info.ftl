<#-- An info page (ADR-0180), such as the first page of an invitation link. -->
<#-- It says each thing once: the title holds the message, and the body names the next steps. -->
<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "header">
        <#if messageHeader??>
            ${kcSanitize(msg("${messageHeader}"))?no_esc}
        <#else>
            ${message.summary}
        </#if>
    <#elseif section = "form">
    <div id="kc-info-message">
        <#if requiredActions??>
            <p class="instruction">${msg("esNextSteps")}</p>
            <ul class="es-steps">
                <#list requiredActions as reqActionItem>
                    <li>${kcSanitize(msg("requiredAction.${reqActionItem}"))?no_esc}</li>
                </#list>
            </ul>
        <#elseif messageHeader??>
            <p class="instruction">${message.summary}</p>
        </#if>
        <#if skipLink??>
        <#else>
            <#if pageRedirectUri?has_content>
                <p><a href="${pageRedirectUri}">${kcSanitize(msg("backToApplication"))?no_esc}</a></p>
            <#elseif actionUri?has_content>
                <p><a href="${actionUri}">${kcSanitize(msg("proceedWithAction"))?no_esc}</a></p>
            <#elseif (client.baseUrl)?has_content>
                <p><a href="${client.baseUrl}">${kcSanitize(msg("backToApplication"))?no_esc}</a></p>
            </#if>
        </#if>
    </div>
    </#if>
</@layout.registrationLayout>
