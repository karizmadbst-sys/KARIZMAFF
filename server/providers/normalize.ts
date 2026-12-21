import { calculateAccountAge, normalizeUnixSeconds } from './age.ts';
import type { NormalizedFreeFireAccount } from './types.ts';

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function isSentinelEmpty(str: string): boolean {
  const lower = str.trim().toLowerCase();
  return !lower || lower === 'none' || lower === 'null' || lower === 'n/a' || lower === 'undefined';
}

function parseJsonRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed.startsWith('{')) return null;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return asRecord(parsed);
    } catch {
      return null;
    }
  }
  return null;
}

function readString(obj: Record<string, unknown> | null, keys: string[], maxLen: number): string | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && !isSentinelEmpty(val)) {
      return val.trim().slice(0, maxLen);
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val).slice(0, maxLen);
    }
  }
  return null;
}

function readInt(obj: Record<string, unknown> | null, keys: string[], min = 0, max = Number.MAX_SAFE_INTEGER): number | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (val === null || val === undefined || val === '') continue;
    if (typeof val === 'string' && isSentinelEmpty(val)) continue;
    const num = typeof val === 'number' ? val : Number(String(val).trim());
    if (Number.isFinite(num)) {
      const intVal = Math.floor(num);
      if (intVal >= min && intVal <= max) return intVal;
    }
  }
  return null;
}

function normalizeRegion(raw: string | null, fallbackRegion: string): string {
  const candidate = (raw || fallbackRegion || 'UNKNOWN').toUpperCase().replace(/[^A-Z0-9_]/g, '');
  if (!candidate || candidate === 'AUTO') return 'UNKNOWN';
  return candidate.slice(0, 16);
}

function readSafeHttpUrl(obj: Record<string, unknown> | null, keys: string[]): string | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val !== 'string') continue;
    const trimmed = val.trim();
    if (!trimmed || trimmed.length > 500 || isSentinelEmpty(trimmed)) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      // Ignore non-URL icon IDs or malformed URLs
    }
  }
  return null;
}

function readAllFieldsValue(root: Record<string, unknown>, targetKey: string): unknown {
  const list = root.all_fields;
  if (!Array.isArray(list)) return null;
  for (const item of list) {
    const rec = asRecord(item);
    if (rec && rec.key === targetKey) {
      return rec.value ?? null;
    }
  }
  return null;
}

/**
 * Normalizes real upstream Free Fire API JSON payloads without ever fabricating
 * missing fields or estimating account creation dates from player level.
 */
export function normalizeProviderPayload(
  payload: unknown,
  requestedUid: string,
  requestedRegion: string,
  providerId: string,
): NormalizedFreeFireAccount | null {
  const root = asRecord(payload);
  if (!root) return null;

  // Reject explicit failure envelopes such as { success: false, error: "ACCOUNTS_EMPTY" }
  if (root.success === false) return null;

  // Support common wrapper structures: { result: { basicInfo } }, { raw_data: "<json>" }, { basicInfo }, { AccountInfo }, { data: { basicInfo } }, or flat object
  const nestedResult = asRecord(root.result);
  const nestedData = asRecord(root.data);
  const rawDataObj = parseJsonRecord(root.raw_data);

  const basicInfo =
    asRecord(rawDataObj?.AccountInfo) ||
    asRecord(nestedResult?.basicInfo) ||
    asRecord(nestedResult?.AccountInfo) ||
    asRecord(root.basicInfo) ||
    asRecord(root.AccountInfo) ||
    asRecord(root.basic_info) ||
    asRecord(nestedData?.basicInfo) ||
    asRecord(nestedData?.AccountInfo) ||
    nestedResult ||
    nestedData ||
    root;

  const profileInfo =
    asRecord(rawDataObj?.AccountProfileInfo) ||
    asRecord(nestedResult?.profileInfo) ||
    asRecord(root.profileInfo) ||
    asRecord(nestedData?.profileInfo);

  const profileCard =
    asRecord(nestedResult?.profileCard) ||
    asRecord(root.profileCard) ||
    asRecord(nestedData?.profileCard);

  const equippedItems =
    asRecord(rawDataObj?.EquippedItemsInfo) ||
    asRecord(nestedResult?.equippedItemsInfo) ||
    asRecord(root.EquippedItemsInfo);

  const clanBasicInfo =
    asRecord(rawDataObj?.GuildInfo) ||
    asRecord(nestedResult?.clanBasicInfo) ||
    asRecord(root.clanBasicInfo) ||
    asRecord(root.GuildInfo) ||
    asRecord(root.guild) ||
    asRecord(nestedData?.clanBasicInfo);

  const socialInfo =
    asRecord(rawDataObj?.SocialInfo) ||
    asRecord(nestedResult?.socialInfo) ||
    asRecord(root.socialInfo) ||
    asRecord(root.social_info) ||
    asRecord(nestedData?.socialInfo);

  const primeInfo =
    asRecord(nestedResult?.primeLevel) ||
    asRecord(nestedResult?.primeInfo) ||
    asRecord(root.primeLevel) ||
    asRecord(root.primeInfo) ||
    asRecord(basicInfo?.primeLevel) ||
    asRecord(nestedData?.primeInfo);

  const accountIdRaw =
    readString(basicInfo, ['accountId', 'account_id', 'uid', 'id'], 20) ||
    readString(socialInfo, ['accountId', 'account_id'], 20) ||
    readString(root, ['uid', 'accountId', 'account_id'], 20);

  const nickname =
    readString(basicInfo, ['nickname', 'AccountName', 'name', 'playerName'], 100) ||
    readString(root, ['name', 'nickname', 'AccountName'], 100);

  // Strictly require a real accountId returned by the provider that matches the searched UID
  if (!accountIdRaw) {
    return null;
  }

  const uidDigits = accountIdRaw.replace(/\D/g, '');
  const expectedUidDigits = requestedUid.replace(/\D/g, '');
  if (!/^\d{5,15}$/.test(uidDigits) || uidDigits !== expectedUidDigits) {
    return null;
  }

  if (!nickname) {
    return null;
  }

  const level =
    readInt(basicInfo, ['level', 'AccountLevel', 'lvl'], 0, 200) ??
    readInt(root, ['level', 'AccountLevel', 'lvl'], 0, 200);

  const region = normalizeRegion(
    readString(basicInfo, ['region', 'AccountRegion', 'server'], 16) ||
      readString(root, ['region', 'AccountRegion', 'server'], 16),
    requestedRegion,
  );

  // Strictly extract genuine creation timestamp — NEVER estimate from level!
  // Prefer exact Unix seconds from AccountCreateTime / createAt over truncated minute-level strings.
  const rawCreateAt =
    basicInfo?.AccountCreateTime ??
    basicInfo?.createAt ??
    basicInfo?.createdAt ??
    basicInfo?.create_at ??
    nestedResult?.createAt ??
    readAllFieldsValue(root, 'created_at') ??
    root.createAt ??
    root.createdAt ??
    root.created_at;

  const createAtUnix = normalizeUnixSeconds(rawCreateAt);
  const age = createAtUnix !== null ? calculateAccountAge(createAtUnix) : null;

  const rawLastLogin =
    basicInfo?.AccountLastLogin ??
    basicInfo?.lastLoginAt ??
    basicInfo?.last_login_at ??
    nestedResult?.lastLoginAt ??
    readAllFieldsValue(root, 'last_login') ??
    root.lastLoginAt ??
    root.last_login;
  const lastLoginAtUnix = normalizeUnixSeconds(rawLastLogin);

  const liked =
    readInt(basicInfo, ['liked', 'AccountLikes', 'likes'], 0, 1_000_000_000) ??
    readInt(root, ['liked', 'AccountLikes', 'likes'], 0, 1_000_000_000);
  const exp =
    readInt(basicInfo, ['exp', 'AccountEXP'], 0, 1_000_000_000_000) ??
    readInt(root, ['exp', 'AccountEXP'], 0, 1_000_000_000_000);
  const badgeCount =
    readInt(basicInfo, ['badgeCnt', 'badgeCount', 'badges'], 0, 100_000) ??
    readInt(equippedItems, ['EquippedBPBadges'], 0, 100_000) ??
    readInt(root, ['bp_badges', 'equipped_bp_badges', 'badgeCnt', 'badgeCount'], 0, 100_000);
  const releaseVersion =
    readString(basicInfo, ['releaseVersion', 'obVersion'], 24) ||
    readString(rawDataObj, ['ReleaseVersion'], 24) ||
    readString(root, ['release_version', 'releaseVersion', 'most_recent_ob'], 24);
  const signature =
    readString(socialInfo, ['signature', 'bio'], 300) ||
    readString(profileInfo, ['signature', 'bio'], 300) ||
    readString(basicInfo, ['signature', 'bio'], 300) ||
    readString(nestedResult, ['signature', 'bio'], 300) ||
    readString(root, ['signature', 'bio'], 300);
  const guildName =
    readString(clanBasicInfo, ['clanName', 'guildName', 'GuildName', 'name'], 64) ||
    readString(root, ['guild_name', 'guildName'], 64);

  // Use head_id / headPic / EquippedAvatarId (profile icon), NOT character avatar_id
  const headPicRaw =
    basicInfo?.headPic ??
    basicInfo?.headpic ??
    profileInfo?.headPic ??
    profileInfo?.headpic ??
    equippedItems?.EquippedAvatarId ??
    root.head_id ??
    root.equipped_avatar_id ??
    null;

  let avatarUrl =
    readSafeHttpUrl(basicInfo, ['headPic', 'headpic', 'avatarUrl', 'avatar_url', 'profilePic', 'iconUrl', 'avatar']) ||
    readSafeHttpUrl(profileInfo, ['headPic', 'headpic', 'avatarUrl', 'iconUrl']) ||
    readSafeHttpUrl(nestedResult, ['headPic', 'headpic', 'avatarUrl']) ||
    readSafeHttpUrl(root, ['headPic', 'headpic', 'avatarUrl']);

  // Both garenaow-freefirelikes and auraffx-api return numeric profile icon IDs that resolve via GetOneDb as exact raw PNGs
  if (!avatarUrl && (providerId === 'garenaow-freefirelikes' || providerId === 'auraffx-api')) {
    const headPicId =
      readInt(basicInfo, ['headPic', 'headpic', 'avatarId'], 10_000, 9_999_999_999_999) ??
      readInt(equippedItems, ['EquippedAvatarId'], 10_000, 9_999_999_999_999) ??
      readInt(root, ['head_id', 'equipped_avatar_id', 'headPic', 'headpic'], 10_000, 9_999_999_999_999);
    if (headPicId !== null) {
      avatarUrl = `/api/avatar?id=${headPicId}`;
    }
  }

  const bannerUrl =
    readSafeHttpUrl(profileCard, ['png', 'jpg', 'webp']) ||
    readSafeHttpUrl(basicInfo, ['bannerUrl', 'banner_url']) ||
    readSafeHttpUrl(profileInfo, ['bannerUrl']) ||
    readSafeHttpUrl(root, ['banner_image', 'bannerUrl']);

  const primeLevel =
    readInt(basicInfo, ['primeLevel', 'prime_level', 'PrimeLevel'], 1, 50) ??
    readInt(primeInfo, ['level', 'primeLevel', 'tier'], 1, 50) ??
    readInt(nestedResult, ['primeLevel', 'prime_level'], 1, 50) ??
    readInt(root, ['primeLevel', 'prime_level'], 1, 50);

  // Structured diagnostic log showing returned API sections and mapped UI fields (no secrets/cookies)
  console.info(
    '[FF-MAP]',
    JSON.stringify({
      provider: providerId,
      requestedUid: expectedUidDigits,
      queriedRegion: requestedRegion,
      topLevelKeysCount: Object.keys(root).length,
      hasRawData: Boolean(rawDataObj),
      resultKeys: nestedResult ? Object.keys(nestedResult) : [],
      basicInfoKeys: basicInfo ? Object.keys(basicInfo) : [],
      hasProfileInfo: Boolean(profileInfo),
      hasProfileCard: Boolean(profileCard),
      hasClanBasicInfo: Boolean(clanBasicInfo),
      mapped: {
        uid: uidDigits,
        nickname,
        level,
        region,
        liked,
        headPicRaw,
        avatarUrl,
        bannerUrl,
        primeLevel,
        guildName,
        createAtRaw: rawCreateAt ?? null,
        createAtUnix,
        lastLoginAtRaw: rawLastLogin ?? null,
        lastLoginAtUnix,
        hasSignature: Boolean(signature),
      },
    }),
  );

  return {
    uid: uidDigits,
    nickname: nickname || 'Unknown',
    level,
    region,
    createAtUnix,
    creationDateAvailable: age !== null,
    age,
    lastLoginAtUnix,
    liked,
    exp,
    releaseVersion,
    signature,
    guildName,
    badgeCount,
    avatarUrl,
    bannerUrl,
    primeLevel,
    provider: providerId,
    fetchedAtIso: new Date().toISOString(),
  };
}
