<#-- The layout of every sign-in page (ADR-0180): a dark brand panel on the left and the form on the right. -->
<#-- It keeps the hooks of the base layout, so each base page still fills its header, form, and info sections. -->
<#import "footer.ftl" as loginFooter>
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html lang="${lang}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>${msg("loginTitle",(realm.displayName!''))}</title>
    <link rel="icon" type="image/svg+xml" href="${url.resourcesPath}/img/favicon.svg" />
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="importmap">
        {
            "imports": {
                "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js"
            }
        }
    </script>
    <script type="module">
        import { startSessionPolling } from "${url.resourcesPath}/js/authChecker.js";

        startSessionPolling(
            "${url.ssoLoginInOtherTabsUrl?no_esc}"
        );
    </script>
    <script type="module">
        document.addEventListener("click", (event) => {
            const link = event.target.closest("a[data-once-link]");

            if (!link) {
                return;
            }

            if (link.getAttribute("aria-disabled") === "true") {
                event.preventDefault();
                return;
            }

            link.setAttribute("role", "link");
            link.setAttribute("aria-disabled", "true");
        });
    </script>
    <#if authenticationSession??>
        <script type="module">
            import { checkAuthSession } from "${url.resourcesPath}/js/authChecker.js";

            checkAuthSession(
                "${authenticationSession.authSessionIdHash}"
            );
        </script>
    </#if>
</head>

<body class="es-login ${bodyClass}" data-page-id="login-${pageId}">
<div class="es-layout">
    <header class="es-brand">
        <p class="es-brand-name">
            <svg class="es-brand-mark" width="28" height="28" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <rect x="2" y="2" width="7" height="7" fill="#ff9f1c"/>
                <rect x="11" y="2" width="7" height="7" fill="#4fa3f7"/>
                <rect x="2" y="11" width="7" height="7" fill="#c9a7eb"/>
                <rect x="11" y="11" width="7" height="7" fill="#ff3d9a"/>
            </svg>
            ${msg("esAppName")}
        </p>
        <div class="es-stickies" aria-hidden="true">
            <div class="es-sticky es-sticky-actor">
                <svg viewBox="0 0 96 76" preserveAspectRatio="none" focusable="false"><rect x="0.5" y="0.5" width="95" height="75"/></svg>
                <span>${msg("esStickyActor")}</span>
            </div>
            <div class="es-sticky es-sticky-command">
                <svg viewBox="0 0 140 110" preserveAspectRatio="none" focusable="false"><polygon points="0.5,0.5 117.6,0.5 139.4,55 117.6,109.5 0.5,109.5"/></svg>
                <span>${msg("esStickyCommand")}</span>
            </div>
            <div class="es-sticky es-sticky-event">
                <svg viewBox="0 0 130 130" preserveAspectRatio="none" focusable="false"><rect x="0.5" y="0.5" width="129" height="129"/></svg>
                <span>${msg("esStickyEvent")}</span>
            </div>
            <div class="es-sticky es-sticky-policy">
                <svg viewBox="0 0 140 120" preserveAspectRatio="none" focusable="false"><rect x="0.5" y="0.5" width="139" height="119" rx="20"/></svg>
                <span>${msg("esStickyPolicy")}</span>
            </div>
            <div class="es-sticky es-sticky-hotspot">
                <svg viewBox="0 0 130 130" preserveAspectRatio="none" focusable="false"><polygon points="65,0.7 129.3,65 65,129.3 0.7,65"/></svg>
            </div>
        </div>
        <p class="es-pitch">${msg("esPitch")}</p>
    </header>

    <main class="es-main">
        <div class="es-card">
            <#if !(auth?has_content && auth.showUsername() && !auth.showResetCredentials())>
                <h1 id="kc-page-title"><#nested "header"></h1>
            <#else>
                <#nested "show-username">
                <h1 id="kc-page-title"><#nested "header"></h1>
                <p id="kc-username" class="es-attempted">
                    <span id="kc-attempted-username">${auth.attemptedUsername}</span>
                    <a id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
                </p>
            </#if>

            <#assign ledeKey = "esLede." + pageId>
            <#assign ledeText = msg(ledeKey)>
            <#if ledeText != ledeKey>
                <p class="es-lede">${ledeText}</p>
            </#if>

            <#-- An app-initiated action does not warn about the action it is about to run. -->
            <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
                <div id="es-message" class="${properties.kcAlertClass!} es-alert-${message.type}" role="<#if message.type = 'error' || message.type = 'warning'>alert<#else>status</#if>">
                    <svg class="es-alert-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
                        <#if message.type = 'success'>
                            <circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>
                        <#elseif message.type = 'info'>
                            <circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>
                        <#else>
                            <circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>
                        </#if>
                    </svg>
                    <span>${kcSanitize(message.summary)?no_esc}</span>
                </div>
            </#if>

            <#nested "form">

            <#if auth?has_content && auth.showTryAnotherWayLink()>
                <form id="kc-select-try-another-way-form" action="${url.loginAction}" method="post">
                    <input type="hidden" name="tryAnotherWay" value="on"/>
                    <p><button type="submit" class="es-link-button" id="try-another-way">${msg("doTryAnotherWay")}</button></p>
                </form>
            </#if>

            <#nested "socialProviders">

            <#if displayInfo>
                <div id="kc-info" class="es-info">
                    <#nested "info">
                </div>
            </#if>

            <@loginFooter.content/>
        </div>
    </main>
</div>
</body>
</html>
</#macro>
