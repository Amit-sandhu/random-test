import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("png");
Config.setChromiumOpenGlRenderer("swiftshader");
Config.overrideWebpackConfig((config) => {
  return config;
});