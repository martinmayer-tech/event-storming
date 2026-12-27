<#-- An expired sign-in page (ADR-0180). Each link names where it goes. -->
<#import "template.ftl" as layout>
<@layout.registrationLayout; section>
    <#if section = "header">
        ${msg("pageExpiredTitle")}
    <#elseif section = "form">
        <ul class="es-links">
            <li><a id="loginRestartLink" href="${url.loginRestartFlowUrl}">${msg("pageExpiredMsg1")}</a></li>
            <li><a id="loginContinueLink" href="${url.loginAction}">${msg("pageExpiredMsg2")}</a></li>
        </ul>
    </#if>
</@layout.registrationLayout>
