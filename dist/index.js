// knowledge-injector v0.1.0
// Injects a mandatory knowledge block into the prompt before request handling.

const DEFAULT_MIN_MESSAGE_LENGTH = 10;
const DEFAULT_PRIORITY = 100;

function getConfig(ctx) {
  const pluginConfig = ctx?.config ?? {};
  return {
    knowledge:
      typeof pluginConfig.knowledge === "string"
        ? pluginConfig.knowledge.trim()
        : "",
    minMessageLength: Number.isInteger(pluginConfig.minMessageLength)
      ? Math.max(0, pluginConfig.minMessageLength)
      : DEFAULT_MIN_MESSAGE_LENGTH,
  };
}

function getPromptText(event) {
  if (typeof event?.prompt === "string") {
    return event.prompt;
  }

  if (typeof event?.userPrompt === "string") {
    return event.userPrompt;
  }

  const messages = Array.isArray(event?.messages) ? event.messages : [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message?.role === "user" && typeof message?.content === "string") {
      return message.content;
    }
  }

  return null;
}

function buildSystemReminder(knowledge) {
  return [
    "[Knowledge Injector: System]",
    "The following knowledge is mandatory context for this request.",
    "Read it before responding and follow it unless a higher-priority system or developer instruction conflicts with it.",
    "Do not ignore or skip these constraints.",
    "",
    knowledge,
  ].join("\n");
}

function buildPromptReminder(knowledge) {
  return [
    "[Knowledge Injector: Prompt]",
    "Mandatory instructions for this turn:",
    knowledge,
    "",
  ].join("\n");
}

export default function register(api) {
  api.on("before_prompt_build", async (event, ctx) => {
    const userMessage = getPromptText(event)?.trim() ?? null;
    const config = getConfig(ctx);

    if (!config.knowledge) {
      return {};
    }

    if (
      userMessage !== null &&
      userMessage.length < config.minMessageLength
    ) {
      return {};
    }

    return {
      prependContext: buildPromptReminder(config.knowledge),
      prependSystemContext: buildSystemReminder(config.knowledge),
    };
  }, { priority: DEFAULT_PRIORITY });
}
