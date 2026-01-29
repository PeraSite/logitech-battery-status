#!/usr/bin/env bun

import { $ } from "bun";
import { join } from "path";

// 스크립트가 있는 디렉토리 기준으로 절대 경로 설정
const projectRoot = import.meta.dir;
const targetScript = join(projectRoot, "src/index.ts");

async function runUntilSuccess() {
  let attempt = 0;

  while (true) {
    attempt++;

    try {
      // bun run 실행
      const result = await $`bun run ${targetScript}`.text();

      // 출력이 있으면 JSON 파싱 시도
      if (result.trim()) {
        try {
          const json = JSON.parse(result.trim());

          // 성공한 경우 종료
          if (json.success) {
            console.log(json.battery);
            process.exit(0);
          }
        } catch {
          // JSON 파싱 실패 시 원본 출력
          console.log(result);
        }
      }
    } catch (error: any) {
      // 실행 오류 발생 시 계속 시도
      if (error.stderr) {
        // stderr가 있으면 JSON 형식으로 파싱 시도
        try {
          const json = JSON.parse(error.stderr.toString().trim());
          if (json.success) {
            process.exit(0);
          }
        } catch {
          // stderr를 그대로 출력하지 않고 재시도
        }
      }

      if (error.stdout) {
        // stdout이 있으면 JSON 형식으로 파싱 시도
        try {
          const json = JSON.parse(error.stdout.toString().trim());
          if (json.success) {
            process.exit(0);
          }
        } catch {
          // 파싱 실패 시 재시도
        }
      }
    }
  }
}

// 실행
runUntilSuccess();
