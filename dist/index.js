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

function buildReminder(knowledge) {
  return [
    "[Knowledge Injector]",
    "The following knowledge is mandatory context for this request.",
    "Read it before responding and follow it unless a higher-priority system or developer instruction conflicts with it.",
    "",
    knowledge,
  ].join("\n");
}

export default function register(api) {
  api.on("before_prompt_build", async (event, ctx) => {
    const userMessage =
      typeof event?.prompt === "string" ? event.prompt.trim() : null;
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
      prependSystemContext: buildReminder(config.knowledge),
    };
  }, { priority: DEFAULT_PRIORITY });
}
