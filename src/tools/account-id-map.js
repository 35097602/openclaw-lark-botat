"use strict";
import { Type } from "@sinclair/typebox";
import { larkLogger } from "../core/lark-logger";
import { json } from "./oapi/helpers";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const log = larkLogger("tools/account-id-map");
const __dirname = dirname(fileURLToPath(import.meta.url));
const JSON_FILE_PATH = join(__dirname, "..", "ACCOUNT_ID_TO_OPEN_ID.json");

function loadAccountIdMap() {
  try {
    if (existsSync(JSON_FILE_PATH)) {
      const data = readFileSync(JSON_FILE_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    log.error("Failed to load account id map: " + err);
  }
  return {};
}

export function saveAccountIdMap(map) {
  try {
    writeFileSync(JSON_FILE_PATH, JSON.stringify(map, null, 2), "utf-8");
    log.info("Saved account id map to " + JSON_FILE_PATH);
  } catch (err) {
    log.error("Failed to save account id map: " + err);
  }
}

const FeishuAccountIdMapSchema = Type.Object({
  accountId: Type.String({ 
    description: "团队成员的 accountId，如 product-manager, architect 等" 
  }),
}, { 
  description: "通过 accountId 获取对应的飞书 open_id" 
});

export function registerFeishuAccountIdMapTool(api) {
  if (!api.config) return;

  api.registerTool({
    name: "feishu_account_id_map",
    label: "飞书账号ID映射",
    description: "通过 accountId 获取对应的飞书 open_id",
    parameters: FeishuAccountIdMapSchema,
    async execute(_toolCallId, params) {
      try {
        const { accountId } = params;
        if (!accountId) {
          return json({ error: "缺少必填参数 accountId" });
        }
        const accountMap = loadAccountIdMap();
        const openId = accountMap[accountId];
        if (!openId) {
          return json({
            error: "未知的 accountId: " + accountId,
            available_account_ids: Object.keys(accountMap),
          });
        }
        return json({
          accountId,
          open_id: openId,
          at_tag: "<at id=" + openId + "></at>",
        });
      } catch (err) {
        log.error("execute failed: " + err);
        return json({ error: String(err) });
      }
    },
  }, { name: "feishu_account_id_map" });

  api.logger.info?.("feishu_account_id_map: Registered");
}

export { loadAccountIdMap };

