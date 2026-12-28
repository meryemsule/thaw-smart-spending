import type { StorybookConfig } from "@storybook/react-vite";
const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../stories/**/*.stories.tsx"],
  viteFinal(config) {
    return {
      ...config,
      resolve: {
        ...config.resolve,
        alias: { "react-native": "react-native-web" },
        extensions: [
          ".web.tsx",
          ".web.ts",
          ".tsx",
          ".ts",
          ".web.js",
          ".js",
          ".mjs",
          ".jsx",
          ".json",
        ],
      },
      define: { ...config.define, __DEV__: "false" },
    };
  },
};
export default config;
