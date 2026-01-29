#!/usr/bin/env bun

import { $ } from "bun";
import { join } from "path";

// 스크립트가 있는 디렉토리 기준으로 절대 경로 설정
const projectRoot = import.meta.dir;
const targetScript = join(projectRoot, "src/index.ts");

while (true) {
  const json = await $`bun run ${targetScript}`.json();

  if (json.success) {
    console.log(json.battery);
    break;
  }
}
