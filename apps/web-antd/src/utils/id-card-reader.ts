/**
 * 神思身份证读卡器 WebSocket 对接工具
 *
 * 前置条件：在客户端电脑上安装「神思 SS628100 型读卡服务安装包」
 * 下载地址：https://download.csdn.net/download/weixin_50627859/18768543
 * 安装后本地常驻服务监听 ws://127.0.0.1:9000
 *
 * 通信协议：
 * - 发送：<ReadIdCard>
 * - 接收：<执行结果,证件类型,姓名,性别,民族,民族代码,出生日期,住址,身份证号码,签发机关,发卡日期,卡有效期,头像照片base64编码>
 * - 执行结果：0 为读卡成功，其他为读卡失败
 * - 证件类型：A 为第二代居民身份证，I 为外国人永久居留证
 */

/** 读卡结果 */
export interface IdCardData {
  /** 是否成功 */
  success: boolean;
  /** 错误消息（失败时） */
  errorMessage?: string;
  /** 证件类型：A=二代身份证，I=外国人永久居留证 */
  cardType?: string;
  /** 姓名 */
  name?: string;
  /** 性别 */
  sex?: string;
  /** 民族 */
  nation?: string;
  /** 民族代码 */
  nationCode?: string;
  /** 出生日期（原始格式 YYYYMMDD） */
  bornDate?: string;
  /** 住址 */
  address?: string;
  /** 身份证号码 */
  idCard?: string;
  /** 签发机关 */
  issueDept?: string;
  /** 发卡日期 */
  issueDate?: string;
  /** 卡有效期 */
  expireDate?: string;
  /** 头像照片 base64 编码（不含 data:image 前缀） */
  photoBase64?: string;
}

/** 读卡器连接状态 */
export type ReaderStatus = 'disconnected' | 'connecting' | 'connected' | 'reading';

/** 默认 WebSocket 地址 */
const DEFAULT_WS_URL = 'ws://127.0.0.1:9000';

/** 读卡超时时间（ms） */
const READ_TIMEOUT = 10_000;

/** 连接超时时间（ms） */
const CONNECT_TIMEOUT = 5_000;

/**
 * 神思身份证读卡器 WebSocket 客户端
 *
 * 用法：
 * ```ts
 * const reader = new IdCardReader();
 * await reader.connect();
 * const data = await reader.readCard();
 * if (data.success) {
 *   console.log(data.name, data.idCard);
 * }
 * reader.disconnect();
 * ```
 */
export class IdCardReader {
  private ws: WebSocket | null = null;
  private wsUrl: string;

  /** 当前状态 */
  status: ReaderStatus = 'disconnected';

  /** 状态变化回调 */
  onStatusChange?: (status: ReaderStatus) => void;

  constructor(wsUrl: string = DEFAULT_WS_URL) {
    this.wsUrl = wsUrl;
  }

  /** 连接读卡服务 */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      this.setStatus('connecting');

      try {
        this.ws = new WebSocket(this.wsUrl);
      } catch {
        reject(new Error('无法创建 WebSocket 连接，请确认读卡服务已安装并启动'));
        this.setStatus('disconnected');
        return;
      }

      const connectTimer = setTimeout(() => {
        if (this.ws?.readyState !== WebSocket.OPEN) {
          this.ws?.close();
          this.setStatus('disconnected');
          reject(new Error('连接超时，请确认读卡服务已启动（端口 9000）'));
        }
      }, CONNECT_TIMEOUT);

      this.ws.onopen = () => {
        clearTimeout(connectTimer);
        this.setStatus('connected');
        resolve();
      };

      this.ws.onerror = () => {
        clearTimeout(connectTimer);
        this.setStatus('disconnected');
        reject(new Error('连接失败，请确认读卡服务已安装并启动'));
      };

      this.ws.onclose = () => {
        clearTimeout(connectTimer);
        this.setStatus('disconnected');
      };
    });
  }

  /** 读卡（发送 <ReadIdCard>，等待响应） */
  readCard(): Promise<IdCardData> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('未连接，请先调用 connect()'));
        return;
      }

      this.setStatus('reading');

      const readTimer = setTimeout(() => {
        this.setStatus('connected');
        resolve({
          success: false,
          errorMessage: '读卡超时，请将身份证放置在读卡器上后重试',
        });
      }, READ_TIMEOUT);

      // 覆盖 onmessage 临时处理本次读卡响应
      this.ws.onmessage = (event) => {
        clearTimeout(readTimer);
        this.setStatus('connected');
        try {
          const data = this.parseResponse(String(event.data));
          resolve(data);
        } catch {
          resolve({
            success: false,
            errorMessage: '解析读卡响应失败',
          });
        }
      };

      // 发送读卡指令
      this.ws.send('<ReadIdCard>');
    });
  }

  /** 解析读卡响应 */
  private parseResponse(raw: string): IdCardData {
    // 去除首尾的 < 和 >
    let content = raw.trim();
    if (content.startsWith('<')) content = content.slice(1);
    if (content.endsWith('>')) content = content.slice(0, -1);

    // 按逗号分割
    const fields = content.split(',');
    const [
      resultStr,
      cardType,
      name,
      sex,
      nation,
      nationCode,
      bornDate,
      address,
      idCard,
      issueDept,
      issueDate,
      expireDate,
      photoBase64,
    ] = fields;

    const result = Number(resultStr);

    if (result !== 0) {
      const errorMap: Record<number, string> = {
        [-1]: '操作失败',
        [-5]: '软件授权文件错误或没有授权文件',
        [-6]: '设备连接错误',
        [-7]: '验证卡失败，没有找到卡或者需要将卡拿离验证区重新读卡',
      };
      return {
        success: false,
        errorMessage: errorMap[result] ?? `读卡失败（错误码 ${result}）`,
      };
    }

    return {
      success: true,
      cardType,
      name,
      sex,
      nation,
      nationCode,
      bornDate,
      address,
      idCard,
      issueDept,
      issueDate,
      expireDate,
      photoBase64,
    };
  }

  /** 断开连接 */
  disconnect() {
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  private setStatus(status: ReaderStatus) {
    this.status = status;
    this.onStatusChange?.(status);
  }
}

/**
 * 一次性读卡快捷方法
 *
 * 连接 -> 读卡 -> 自动断开，适合简单场景
 */
export async function readIdCardOnce(wsUrl?: string): Promise<IdCardData> {
  const reader = new IdCardReader(wsUrl);
  try {
    await reader.connect();
    return await reader.readCard();
  } catch (error) {
    return {
      success: false,
      errorMessage: error instanceof Error ? error.message : '读卡失败',
    };
  } finally {
    reader.disconnect();
  }
}

type IdCardListener = (data: IdCardData) => void;
const globalReader = new IdCardReader();
const globalListeners = new Set<IdCardListener>();
let globalListening = false;
let latestGlobalCard: IdCardData | undefined;

/** 在整个单页应用生命周期内持续监听身份证，并在断线后自动重连。 */
export function startGlobalIdCardReader() {
  if (globalListening) return;
  globalListening = true;
  void (async () => {
    while (globalListening) {
      try {
        await globalReader.connect();
        while (globalListening) {
          const result = await globalReader.readCard();
          if (result.success) { latestGlobalCard = result; globalListeners.forEach(listener => listener(result)); }
        }
      } catch {
        globalReader.disconnect();
        await new Promise(resolve => window.setTimeout(resolve, 2000));
      }
    }
  })();
}

export function stopGlobalIdCardReader() {
  globalListening = false;
  globalReader.disconnect();
}

export function onGlobalIdCardRead(listener: IdCardListener) {
  globalListeners.add(listener);
  return () => globalListeners.delete(listener);
}
export function getLatestGlobalIdCard() { return latestGlobalCard; }
