// const queryApiPrefix = new URLSearchParams(window.location.search).get('api');
// const API_PREFIX =
//   window.APPOINTMENT_API_PREFIX ||
//   queryApiPrefix ||
//   '/app-api';

// 生产环境由 jxc.sxqnrj.com 的 Nginx 将该路径转发到外网预约中转服务。
const API_PREFIX = '/appointment-api';
const CACHE_KEY = 'appointment-cache-v1';
const CACHE_TTL = 3 * 24 * 60 * 60 * 1000;

function readCache() {
  try {
    const records = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    const validRecords = Array.isArray(records)
      ? records.filter((item) => item.expiresAt > Date.now())
      : [];
    localStorage.setItem(CACHE_KEY, JSON.stringify(validRecords));
    return validRecords;
  } catch {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // 某些隐私模式不允许访问本地存储
    }
    return [];
  }
}

function saveAppointment(type, id, details) {
  const now = Date.now();
  const records = readCache();
  const record = {
    id,
    type,
    phone: details.phone,
    details,
    createdAt: now,
    expiresAt: now + CACHE_TTL,
  };
  records.unshift(record);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(records.slice(0, 20)));
  } catch {
    // 存储不可用时不影响本次预约成功结果展示
  }
  return record;
}

function formatExpireTime(timestamp) {
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function recordRows(record) {
  if (record.type === 'vehicle') {
    return [
      ['车牌号', record.details.plateNumber],
      ['司机姓名', record.details.driverName],
      ['手机号', record.details.phone],
      ['进场时间', record.details.estimatedArrivalTime],
      ['审批部门', record.details.departmentName],
      ['来访事由', record.details.purpose],
    ];
  }
  return [
    ['访客姓名', record.details.name],
    ['手机号', record.details.phone],
    ['拜访部门', record.details.departmentName || '未填写'],
    ['来访事由', record.details.reason || '未填写'],
    ['来访单位', record.details.visitCompany || '未填写'],
  ];
}

function buildRecordCard(record) {
  const card = document.createElement('div');
  card.className = 'appointment-record';
  const number = document.createElement('div');
  number.className = 'record-number';
  number.textContent = `预约编号：${record.id}`;
  card.append(number);
  for (const [label, value] of recordRows(record)) {
    const row = document.createElement('div');
    row.className = 'record-row';
    const labelElement = document.createElement('span');
    labelElement.textContent = label;
    const valueElement = document.createElement('strong');
    valueElement.textContent = value || '-';
    row.append(labelElement, valueElement);
    card.append(row);
  }
  const expire = document.createElement('div');
  expire.className = 'record-expire';
  expire.textContent = `本机记录保留至 ${formatExpireTime(record.expiresAt)}`;
  card.append(expire);
  return card;
}

function showSuccess(record, form) {
  form.hidden = true;
  const receiptId = document.querySelector('#receipt-id');
  if (receiptId) receiptId.textContent = String(record.id);
  const details = document.querySelector('#appointment-details');
  details.replaceChildren(buildRecordCard(record));
  document.querySelector('#success').classList.add('visible');
}

export async function request(path, options = {}) {
  const response = await fetch(`${API_PREFIX}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      'tenant-id': '166',
      'X-Tenant-Website': window.location.hostname,
      ...options.headers,
    },
  });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('服务器响应格式异常');
  }
  if (!response.ok || body.code !== 0) {
    throw new Error(body.msg || `请求失败（${response.status}）`);
  }
  return body.data;
}

export async function loadDepartments(select) {
  const list = await request('/vehicle/dept/list');
  select.innerHTML = '<option value="">请选择部门</option>';
  for (const item of list || []) {
    const option = document.createElement('option');
    option.value = String(item.id);
    option.textContent = item.name;
    select.append(option);
  }
}

export async function loadReasons(select) {
  const list = await request('/vehicle/reason/list');
  select.innerHTML = '<option value="">请选择来访事由</option>';
  for (const item of list || []) {
    const option = document.createElement('option');
    option.value = item.name;
    option.textContent = item.name;
    select.append(option);
  }
}

export function setupImageUpload(input, preview) {
  const maxFiles = 3;
  // 原图只做一个宽松的保护；真正上传前会压缩至最长边 1280px、JPEG 质量 0.55。
  const maxSourceFileSize = 20 * 1024 * 1024;

  function renderPreview() {
    preview.replaceChildren();
    const files = Array.from(input.files || []);
    for (const file of files) {
      const image = document.createElement('img');
      image.alt = file.name;
      image.src = URL.createObjectURL(file);
      image.addEventListener('load', () => URL.revokeObjectURL(image.src), {
        once: true,
      });
      preview.append(image);
    }
  }

  input.addEventListener('change', () => {
    const files = Array.from(input.files || []);
    if (files.length > maxFiles) {
      input.value = '';
      preview.replaceChildren();
      showLoadError(`最多上传${maxFiles}张图片`);
      return;
    }
    const invalidFile = files.find(
      (file) => !file.type.startsWith('image/') || file.size > maxSourceFileSize,
    );
    if (invalidFile) {
      input.value = '';
      preview.replaceChildren();
      showLoadError('请选择图片文件，且原图单张不能超过20MB');
      return;
    }
    renderPreview();
  });

  input.form?.addEventListener('reset', () => preview.replaceChildren());
  return () => Array.from(input.files || []);
}

export async function uploadAppointmentImages(files) {
  const imageUrls = [];
  for (const file of files || []) {
    const compressedFile = await compressAppointmentImage(file);
    const data = new FormData();
    data.append('file', compressedFile, compressedFile.name);
    const result = await request('/vehicle/appointment-image/upload', {
      method: 'POST',
      body: data,
    });
    const url = typeof result === 'string' ? result : result?.url;
    if (!url) throw new Error('图片上传结果缺少访问地址');
    imageUrls.push(url);
  }
  return imageUrls;
}

async function compressAppointmentImage(file) {
  const maxEdge = 1280;
  const quality = 0.55;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob(
      (result) => result ? resolve(result) : reject(new Error('图片压缩失败')),
      'image/jpeg',
      quality,
    ),
  );
  if (blob.size > 5 * 1024 * 1024) throw new Error('图片压缩后仍超过5MB，请更换图片');
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'appointment';
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

export function setupForm({
  form,
  submitButton,
  onSubmit,
  appointmentType,
  getAppointmentDetails,
}) {
  const notice = document.querySelector('#notice');
  form.addEventListener('input', (event) => {
    event.target.classList.remove('invalid');
    const error = event.target.closest('.field')?.querySelector('.error');
    if (error) error.textContent = '';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    notice.className = 'notice';
    notice.textContent = '';
    if (!form.reportValidity()) return;
    submitButton.disabled = true;
    submitButton.textContent = '正在提交...';
    try {
      const id = await onSubmit();
      const record = saveAppointment(
        appointmentType,
        id,
        getAppointmentDetails(),
      );
      showSuccess(record, form);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      notice.textContent = error.message || '提交失败，请稍后重试';
      notice.className = 'notice error-notice';
      notice.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = '提交预约';
    }
  });
}

export function setupReset(form) {
  document.querySelector('#reset-button').addEventListener('click', () => {
    form.reset();
    form.hidden = false;
    document.querySelector('#success').classList.remove('visible');
    document.querySelector('#appointment-details').replaceChildren();
  });
}

export function restoreLatestAppointment(type, form) {
  const record = readCache().find((item) => item.type === type);
  if (record) showSuccess(record, form);
}

export function setupPhoneQuery(type) {
  const input = document.querySelector('#query-phone');
  const button = document.querySelector('#query-button');
  const result = document.querySelector('#query-result');
  button.addEventListener('click', () => {
    const phone = input.value.trim();
    result.replaceChildren();
    if (!/^1\d{10}$/.test(phone)) {
      result.textContent = '请输入正确的11位手机号';
      result.className = 'query-result query-error';
      return;
    }
    const records = readCache().filter(
      (item) => item.type === type && item.phone === phone,
    );
    if (!records.length) {
      result.textContent = '当前手机三天内没有该手机号的预约记录';
      result.className = 'query-result query-empty';
      return;
    }
    result.className = 'query-result';
    result.append(buildRecordCard(records[0]));
  });
}

export function showLoadError(text) {
  const notice = document.querySelector('#notice');
  notice.textContent = text;
  notice.className = 'notice error-notice';
}
