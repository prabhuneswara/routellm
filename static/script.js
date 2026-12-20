
const $ = (id) => document.getElementById(id);

const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

const providerNames = [
    "gemini",
    "groq",
    "openrouter"
];

let requestRunning = false;
let lastAnswer = "";
let experimentVersion = 0;
let analyticsVersion = 0;


// ==========================================
// 1. PAGE NAVIGATION
// ==========================================

function showPage(pageId) {

    document.querySelectorAll(".page")
        .forEach(page => {
            page.classList.toggle(
                "active",
                page.id === pageId
            );
        });

    document.querySelectorAll(".nav-item")
        .forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.page === pageId
            );
        });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (pageId === "insights") {
        loadPersistentAnalytics();
    }
}

document.querySelectorAll("[data-page]")
    .forEach(button => {

        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });

    });

document.querySelectorAll("[data-go]")
    .forEach(button => {

        button.addEventListener("click", event => {

            event.preventDefault();

            showPage(button.dataset.go);

        });

    });


// ==========================================
// 2. GATEWAY HEALTH CHECK
// ==========================================

async function checkHealth() {

    const status = $("system-status");
    const dot = document.querySelector(".status-dot");

    try {

        const res = await fetch("/health", {
            cache: "no-store"
        });

        if (!res.ok) {
            throw new Error("Gateway offline");
        }

        status.textContent = "GATEWAY ONLINE";

        if (dot) {
            dot.style.background = "#16845b";
        }

    } catch (error) {

        status.textContent = "GATEWAY OFFLINE";

        if (dot) {
            dot.style.background = "#c43c3c";
        }
    }
}

checkHealth();

setInterval(checkHealth, 15000);


// ==========================================
// 3. PROMPT PRESETS
// ==========================================

document.querySelectorAll(".preset")
    .forEach(button => {

        button.addEventListener("click", () => {

            $("prompt").value =
                button.dataset.prompt || "";

            $("prompt").focus();

        });

    });


// ==========================================
// 4. NETWORK NODE INFORMATION
// ==========================================

const nodeInformation = {

    request: {
        title: "Incoming Request",
        description:
            "The user submits a prompt to the RouteLLM gateway.",
        technology: "FastAPI · REST API"
    },

    redis: {
        title: "Redis Rate Limiter",
        description:
            "Controls request frequency using the token bucket algorithm. Guests receive three tokens and registered teams receive five.",
        technology: "Redis · Lua · Token Bucket"
    },

    router: {
        title: "Intelligent Routing Engine",
        description:
            "Routes requests across available AI providers and automatically switches providers when failures occur.",
        technology: "LiteLLM · Circuit Breaker"
    },

    gemini: {
        title: "Google Gemini",
        description:
            "Primary AI provider. Requests are routed here first when the circuit breaker permits.",
        technology: "Google Gemini API"
    },

    groq: {
        title: "Groq",
        description:
            "Secondary provider used when Gemini is unavailable, overloaded or times out.",
        technology: "Groq API"
    },

    openrouter: {
        title: "OpenRouter",
        description:
            "Final fallback provider using available free AI models.",
        technology: "OpenRouter Free Router"
    }

};

document.querySelectorAll(".route-node")
    .forEach(node => {

        node.addEventListener("click", () => {

            document.querySelectorAll(".route-node")
                .forEach(item => {
                    item.classList.remove("selected");
                });

            node.classList.add("selected");

            const key = node.id.replace("node-", "");

            const info = nodeInformation[key];

            if (!info) return;

            const inspector = $("node-inspector");

            inspector.replaceChildren();

            const title = document.createElement("strong");
            title.textContent = info.title;

            const description = document.createElement("p");
            description.textContent = info.description;

            const technology = document.createElement("small");
            technology.textContent = info.technology;

            inspector.append(
                title,
                description,
                technology
            );

        });

    });


// ==========================================
// 5. ROUTING VISUALIZATION
// ==========================================

function activate(id) {

    const element = $(id);

    if (element) {
        element.classList.remove("failed");
        element.classList.add("active");
    }
}

function fail(id) {

    const element = $(id);

    if (element) {
        element.classList.remove("active");
        element.classList.add("failed");
    }
}

function resetRoute() {

    document.querySelectorAll(
        ".route-node, .route-line, .branch-path"
    ).forEach(element => {

        element.classList.remove(
            "active",
            "failed"
        );

    });

    providerNames.forEach(provider => {

        setProviderStatus(
            provider,
            "Standby",
            ""
        );

    });
}

function setProviderStatus(
    provider,
    message,
    state = ""
) {

    const element = $("status-" + provider);

    if (!element) return;

    element.textContent = message;

    element.classList.remove(
        "active",
        "success",
        "failed"
    );

    if (state) {
        element.classList.add(state);
    }
}

function setSummary(message) {

    $("route-summary").textContent = message;
}


// ==========================================
// 6. REQUEST EVENT LOG
// ==========================================

function addLog(message) {

    const log = $("event-log");

    const entry = document.createElement("div");

    const time = new Date().toLocaleTimeString(
        "en-GB"
    );

    entry.textContent = `[${time}] ${message}`;

    log.appendChild(entry);

    log.scrollTop = log.scrollHeight;
}


// ==========================================
// 7. REDIS TOKEN DISPLAY
// ==========================================

function updateTokens(count, capacity = 3) {

    const reservoir = $("token-reservoir");
    const display = $("tokens");

    reservoir.replaceChildren();

    const valid = Number.isFinite(count);

    display.textContent = valid
        ? `${count}/${capacity}`
        : "—";

    for (let i = 0; i < capacity; i++) {

        const token = document.createElement("span");

        token.className = "token";

        if (valid && i < count) {
            token.classList.add("filled");
        }

        reservoir.appendChild(token);
    }
}

function resetDetails() {

    $("provider").textContent = "—";
    $("actual-model").textContent = "—";
    $("latency").textContent = "—";
    $("fallback").textContent = "—";

    updateTokens(null, 3);
}


// ==========================================
// 8. SEND AI REQUEST
// ==========================================

async function sendRequest() {

    const prompt = $("prompt").value.trim();

    if (!prompt) {

        $("response").textContent =
            "Please enter a prompt first.";

        return;
    }

    if (requestRunning) return;

    requestRunning = true;

    const button = $("send-btn");
    const originalButtonText = button.textContent;

    button.disabled = true;
    button.textContent = "Processing...";

    lastAnswer = "";

    resetRoute();
    resetDetails();

    $("event-log").replaceChildren();

    $("response").textContent =
        "Processing your request through RouteLLM...";

    setSummary("Request submitted to gateway.");

    activate("node-request");
    activate("line-1");

    addLog("Request submitted to FastAPI.");

    try {

        const res = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                prompt: prompt
            })

        });

        const data = await res.json();

        // Handle rate limits

        if (res.status === 429) {

            fail("node-redis");

            const retryAfter =
                data.detail?.retry_after ||
                res.headers.get("Retry-After") ||
                12;

            const message =
                data.detail?.message ||
                "Too many requests";

            if (message.includes("Gateway")) {
                updateTokens(null, 3);
            } else {
                updateTokens(0, 3);
            }

            $("response").textContent =
                `${message}. Try again in ${retryAfter} seconds.`;

            setSummary("Request rate limited.");

            addLog(
                `Rate limit reached. Retry in ${retryAfter}s.`
            );

            return;
        }

        // Handle other backend errors

        if (!res.ok) {

            if (res.status === 503) {

                fail("node-redis");

            } else if (res.status === 502) {

                activate("node-redis");
                activate("line-2");
                fail("node-router");

            }

            const message =
                typeof data.detail === "string"
                    ? data.detail
                    : data.detail?.message ||
                      "Request failed";

            throw new Error(message);
        }

        // Redis checkpoint

        activate("node-redis");

        updateTokens(
            data.remaining_tokens,
            data.rate_limit_capacity || 3
        );

        addLog("Redis checkpoint passed.");

        await sleep(300);

        // Routing engine

        activate("line-2");
        activate("node-router");

        addLog("Routing result received.");

        await sleep(350);

        // Visualize unsuccessful providers

        const attempts = data.failed_attempts || [];

        for (const attempt of attempts) {

            const provider =
                attempt.provider.toLowerCase();

            if (!providerNames.includes(provider)) {
                continue;
            }

            if (
                attempt.error ===
                "CircuitBreakerBlocked"
            ) {

                fail("node-" + provider);
                fail(provider + "-line");

                setProviderStatus(
                    provider,
                    "Circuit blocked",
                    "failed"
                );

                addLog(
                    `${attempt.provider}: Circuit breaker blocked request.`
                );

            } else {

                activate(provider + "-line");
                activate("node-" + provider);

                setProviderStatus(
                    provider,
                    "Attempted",
                    "active"
                );

                await sleep(300);

                fail("node-" + provider);
                fail(provider + "-line");

                setProviderStatus(
                    provider,
                    "Failed",
                    "failed"
                );

                addLog(
                    `${attempt.provider}: ${attempt.error}`
                );
            }

            await sleep(250);
        }

        // Visualize successful provider

        const selected =
            data.provider.toLowerCase();

        if (providerNames.includes(selected)) {

            activate(selected + "-line");

            await sleep(350);

            activate("node-" + selected);

            setProviderStatus(
                selected,
                "Success",
                "success"
            );
        }

        // Display final AI response

        lastAnswer = data.answer || "";

        $("response").textContent =
            lastAnswer || "No response text returned.";

        $("provider").textContent =
            data.provider || "—";

        $("actual-model").textContent =
            data.actual_model ||
            data.model ||
            "—";

        $("latency").textContent =
            `${data.latency}s`;

        $("fallback").textContent =
            data.fallback_used ? "Yes" : "No";

        setSummary(
            data.fallback_used
                ? `Fallback successful. Response delivered by ${data.provider}.`
                : `Request successfully routed to ${data.provider}.`
        );

        addLog(
            `${data.provider} returned a response.`
        );

        addLog(
            `Request completed in ${data.latency}s.`
        );

    } catch (error) {

        $("response").textContent =
            "Request failed: " + error.message;

        setSummary("Request could not be completed.");

        addLog("Error: " + error.message);

    } finally {

        requestRunning = false;

        button.disabled = false;
        button.textContent = originalButtonText;

        loadPersistentAnalytics();
    }
}

$("send-btn").addEventListener(
    "click",
    sendRequest
);

$("prompt").addEventListener(
    "keydown",
    event => {

        if (
            (event.ctrlKey || event.metaKey) &&
            event.key === "Enter"
        ) {

            event.preventDefault();

            sendRequest();
        }

    }
);


// ==========================================
// 9. COPY AI RESPONSE
// ==========================================

$("copy-response").addEventListener(
    "click",
    async () => {

        if (!lastAnswer) return;

        const button = $("copy-response");

        const originalText = button.textContent;

        try {

            await navigator.clipboard.writeText(
                lastAnswer
            );

            button.textContent = "Copied!";

        } catch (error) {

            button.textContent = "Copy failed";

        }

        setTimeout(() => {

            button.textContent = originalText;

        }, 1500);
    }
);


// ==========================================
// 10. CHAOS LAB SIMULATIONS
// ==========================================

const scenarios = {

    normal: [
        "SIMULATION: Normal request flow",
        "Incoming request received.",
        "Redis rate limit passed.",
        "Gemini provider available.",
        "Gemini returned a response.",
        "Result: Request successful."
    ],

    failure: [
        "SIMULATION: Primary provider failure",
        "Incoming request received.",
        "Redis rate limit passed.",
        "Gemini timed out.",
        "Fallback routing activated.",
        "Groq returned a response.",
        "Result: Request recovered successfully."
    ],

    double: [
        "SIMULATION: Multiple provider failures",
        "Incoming request received.",
        "Redis rate limit passed.",
        "Gemini unavailable.",
        "Groq unavailable.",
        "Routing to OpenRouter.",
        "OpenRouter returned a response.",
        "Result: Double fallback successful."
    ],

    limit: [
        "SIMULATION: Rate limit protection",
        "Guest token bucket capacity: 3",
        "Request 1: Allowed",
        "Request 2: Allowed",
        "Request 3: Allowed",
        "Request 4: Blocked",
        "HTTP 429: Too Many Requests",
        "Result: Gateway protected."
    ]

};

document.querySelectorAll("[data-scenario]")
    .forEach(button => {

        button.addEventListener(
            "click",
            async () => {

                const scenario =
                    button.dataset.scenario;

                const lines = scenarios[scenario];

                if (!lines) return;

                const currentVersion =
                    ++experimentVersion;

                const output = $("experiment-output");

                output.textContent = "";

                for (const line of lines) {

                    if (
                        currentVersion !==
                        experimentVersion
                    ) {
                        return;
                    }

                    output.textContent += line + "\n";

                    await sleep(300);
                }

            }
        );

    });


// ==========================================
// 11. PERSISTENT POSTGRESQL ANALYTICS
// ==========================================

async function loadPersistentAnalytics() {

    const currentVersion = ++analyticsVersion;

    try {

        const res = await fetch("/analytics", {
            cache: "no-store"
        });

        if (!res.ok) {

            throw new Error(
                "Analytics unavailable"
            );
        }

        const data = await res.json();

        if (currentVersion !== analyticsVersion) {
            return;
        }

        $("total-requests").textContent =
            data.total_requests;

        $("successful-requests").textContent =
            data.successful_requests;

        $("average-latency").textContent =
            `${data.average_latency}s`;

        $("total-fallbacks").textContent =
            data.total_fallbacks;

        $("success-rate").textContent =
            `${data.success_rate}%`;

        $("success-ring").style.setProperty(
            "--progress",
            `${data.success_rate}%`
        );

        // Provider distribution

        const counts = data.provider_counts || {};

        const maxCount = Math.max(
            1,
            ...Object.values(counts)
        );

        providerNames.forEach(provider => {

            const count = counts[provider] || 0;

            $("count-" + provider).textContent =
                count;

            $("bar-" + provider).style.width =
                `${count / maxCount * 100}%`;

        });

        // Persistent request history

        const table = $("request-history");

        table.replaceChildren();

        const history = data.history || [];

        if (history.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 5;

            cell.textContent =
                "No requests recorded yet.";

            row.appendChild(cell);
            table.appendChild(row);

            return;
        }

        history.forEach(log => {

            const row = document.createElement("tr");

            const values = [

                new Date(log.created_at)
                    .toLocaleTimeString(),

                log.provider || "—",

                `${log.latency}s`,

                log.fallback_used ? "Yes" : "No",

                log.status === "success"
                    ? "Success"
                    : "Failed"

            ];

            values.forEach((value, index) => {

                const cell =
                    document.createElement("td");

                cell.textContent = value;

                if (index === 4) {

                    cell.style.color =
                        log.status === "success"
                            ? "#16845b"
                            : "#c43c3c";
                }

                row.appendChild(cell);

            });

            table.appendChild(row);

        });

    } catch (error) {

        console.error(
            "Analytics error:",
            error
        );
    }
}


// ==========================================
// 12. AUTOMATIC ANALYTICS REFRESH
// ==========================================

setInterval(() => {

    const analyticsPage = $("insights");

    if (
        analyticsPage &&
        analyticsPage.classList.contains("active")
    ) {

        loadPersistentAnalytics();
    }

}, 10000);


// ==========================================
// 13. INITIALIZE ROUTELLM ATLAS
// ==========================================

resetDetails();

resetRoute();

loadPersistentAnalytics();

console.log(
    "RouteLLM Atlas initialized successfully."
);
