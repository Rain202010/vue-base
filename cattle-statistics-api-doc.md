# 养牛场统计分析 - 接口文档

> 基础路径：`/admin-api`  
> 模块前缀：`/cattle/statistics`  
> 认证方式：Bearer Token  
> 通用响应格式：`{ "code": 0, "msg": "success", "data": ... }`  
> 推荐图表库：[ECharts](https://echarts.apache.org/) / [AntV G2](https://g2.antv.antgroup.com/)

---

## 接口总览

| 模块 | 接口 | 图表类型 | 用途 |
|------|------|---------|------|
| 概览 | `/dashboard-overview` | 数字卡片 | 综合数据卡片 |
| 概览 | `/dashboard-refresh` | - | 手动刷新仪表盘数据 |
| 存栏 | `/status-distribution` | 饼图 | 牛只状态占比 |
| 存栏 | `/barn-head-distribution` | 饼图 | 各棚头数占比 |
| 存栏 | `/weight-distribution-chart` | 柱状图 | 重量区间分布 |
| 存栏 | `/arrival-month-distribution` | 柱状图 | 到场月份分布 |
| 存栏 | `/days-in-farm-distribution` | 柱状图 | 在场天数分布 |
| 成本 | `/cost-composition-pie` | 饼图 | 成本结构占比 |
| 成本 | `/pen-cost-comparison` | 堆叠柱状图 | 各圈成本对比 |
| 趋势 | `/monthly-trend` | 折线/柱状混合 | 月度业务趋势 |
| 排行 | `/pen-ranking` | 表格/横向柱状 | 圈舍综合排行 |
| 排行 | `/cattle-efficiency-ranking` | 表格/横向柱状 | 单头牛效率排行 |
| 预警 | `/alert-list` | 列表(分页) | 牛只预警 |
| 预警 | `/alert-refresh` | - | 手动刷新预警数据 |
| 销售 | `/sale-profit-distribution` | 饼图 | 出售收益分布 |
| 销售 | `/sale-unit-price-distribution` | 柱状图 | 出售单价分布 |
| 关联 | `/days-vs-gain-scatter` | 散点图 | 在场天数vs日增重 |
| 刷新 | `/refresh-all` | - | 一键刷新所有统计数据 |

---

## 一、综合概览

### 1.1 仪表盘卡片数据

**GET** `/cattle/statistics/dashboard-overview`

**用途：** 顶部统计卡片，展示在栏数、出售数、收益、本月支出等核心指标。

**响应：**
```json
{
  "code": 0,
  "data": {
    "inStockCount": 1141,
    "soldCount": 167,
    "deadCount": 0,
    "totalCount": 1308,
    "totalInStockInvestment": 5825400.50,
    "totalEstimatedValue": 6234500.00,
    "totalEstimatedProfit": 409099.50,
    "totalSaleRevenue": 1289500.00,
    "totalSaleCost": 1010500.00,
    "totalSaleProfit": 279000.00,
    "avgProfitRate": 27.61,
    "monthlyNewCount": 35,
    "monthlySoldCount": 56,
    "monthlyFeedCost": 95000.00,
    "monthlyMedicineCost": 1500.00,
    "monthlyOtherCost": 12000.00,
    "monthlyTotalCost": 108500.00
  }
}
```

**字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| inStockCount | Integer | 在栏总数 |
| soldCount | Integer | 已出售总数 |
| deadCount | Integer | 死亡总数 |
| totalCount | Integer | 总头数（含历史） |
| totalInStockInvestment | BigDecimal | 在栏累计总投入(元) |
| totalEstimatedValue | BigDecimal | 在栏预估总价值(元) |
| totalEstimatedProfit | BigDecimal | 在栏预估总收益(元) |
| totalSaleRevenue | BigDecimal | 已售总收入(元) |
| totalSaleCost | BigDecimal | 已售总成本(元) |
| totalSaleProfit | BigDecimal | 已售总利润(元) |
| avgProfitRate | BigDecimal | 已售平均利润率(%) |
| monthlyNewCount | Integer | 本月新增头数 |
| monthlySoldCount | Integer | 本月出售头数 |
| monthlyFeedCost | BigDecimal | 本月饲料合计 |
| monthlyMedicineCost | BigDecimal | 本月药品合计 |
| monthlyOtherCost | BigDecimal | 本月其他费用合计 |
| monthlyTotalCost | BigDecimal | 本月总成本支出 |

**前端展示建议：**
- 顶部 4-6 个数字卡片（如：在栏头数、本月新增、预估收益、累计利润）
- 使用对比箭头（同比/环比）增强视觉效果
- 右上角放"刷新数据"按钮，调用 `/dashboard-refresh`

---

### 1.2 手动刷新仪表盘数据

**POST** `/cattle/statistics/dashboard-refresh`

**用途：** 全量重新计算所有统计指标并写入快照表。建议每天定时执行一次，或用户手动触发。

> 注意：此接口会遍历所有在栏牛只逐条计算成本和预估值，耗时较长（1000头约需10-30秒），前端调用时建议加 loading 提示。

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

**调用时机：**
- 首次部署后调用一次初始化
- 每天凌晨定时任务自动调用
- 用户手动点击"刷新数据"按钮
- 批量录入费用/出售后手动刷新

---

## 二、存栏分析

### 2.1 牛只状态分布（饼图）

**GET** `/cattle/statistics/status-distribution`

**响应：**
```json
{
  "code": 0,
  "data": [
    { "name": "在栏", "value": 1141, "percentage": 87.23 },
    { "name": "已出售", "value": 167, "percentage": 12.77 },
    { "name": "死亡", "value": 0, "percentage": 0.00 }
  ]
}
```

**ECharts 配置示例：**
```javascript
option = {
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', left: 'left' },
  series: [{
    type: 'pie',
    radius: '50%',
    data: data.map(d => ({ name: d.name, value: d.value }))
  }]
}
```

---

### 2.2 各棚头数分布（饼图）

**GET** `/cattle/statistics/barn-head-distribution`

**响应：**
```json
{
  "code": 0,
  "data": [
    { "name": "3号棚", "value": 478, "percentage": 41.89 },
    { "name": "5号棚", "value": 312, "percentage": 27.34 },
    { "name": "1号棚", "value": 215, "percentage": 18.84 },
    { "name": "2号棚", "value": 136, "percentage": 11.92 }
  ]
}
```

**前端展示建议：** 环形饼图（doughnut），中心显示总头数。

---

### 2.3 重量区间分布（柱状图）

**GET** `/cattle/statistics/weight-distribution-chart`

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["0-300", "300-400", "400-500", "500-600", "600-700", "700-800", "800-900", "900-1000", "1000以上"],
    "series": [
      {
        "name": "头数",
        "type": "bar",
        "data": [228, 327, 255, 223, 102, 0, 6, 0, 3]
      }
    ]
  }
}
```

**ECharts 配置示例：**
```javascript
option = {
  xAxis: { type: 'category', data: data.categories },
  yAxis: { type: 'value', name: '头数' },
  series: data.series.map(s => ({ name: s.name, type: 'bar', data: s.data }))
}
```

---

### 2.4 到场月份分布（柱状图）

**GET** `/cattle/statistics/arrival-month-distribution`

**用途：** 展示在栏牛只按到场月份的分布，了解采购节奏。

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["2025-03", "2025-06", "2025-08", "2025-09", "2025-11", "2025-12", "2026-01", "2026-02", "2026-04"],
    "series": [
      {
        "name": "到场头数",
        "type": "bar",
        "data": [1, 16, 95, 25, 286, 73, 85, 286, 274]
      }
    ]
  }
}
```

---

### 2.5 在场天数分布（柱状图）

**GET** `/cattle/statistics/days-in-farm-distribution`

**用途：** 看在栏牛只养殖周期分布，识别长期未出栏个体。

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["0-30天", "30-90天", "90-180天", "180-300天", "300-450天", "450天以上"],
    "series": [
      {
        "name": "头数",
        "type": "bar",
        "data": [85, 359, 286, 348, 60, 3]
      }
    ]
  }
}
```

---

## 三、成本分析

### 3.1 在栏成本构成（饼图）

**GET** `/cattle/statistics/cost-composition-pie`

**用途：** 一眼看清成本构成（采购/饲料/药品/人工/折旧/其他）。

**响应：**
```json
{
  "code": 0,
  "data": [
    { "name": "到场价(采购)", "value": 4523000.00, "percentage": 77.66 },
    { "name": "饲料费用", "value": 980000.00, "percentage": 16.83 },
    { "name": "药品费用", "value": 86500.00, "percentage": 1.49 },
    { "name": "人工费用", "value": 152000.00, "percentage": 2.61 },
    { "name": "折旧摊销", "value": 65000.00, "percentage": 1.12 },
    { "name": "其他费用", "value": 18900.00, "percentage": 0.32 }
  ]
}
```

**前端展示建议：** 玫瑰图（南丁格尔图）或环形饼图，旁边附数据表。

---

### 3.2 各圈成本对比（堆叠柱状图）

**GET** `/cattle/statistics/pen-cost-comparison`

**用途：** 横向对比各圈的饲料/药品/其他费用支出。

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["1-1", "1-2", "1-3", "2-1", "3-11", "5-9"],
    "series": [
      {
        "name": "饲料",
        "type": "bar",
        "data": [12500.00, 15600.00, 13200.00, 18900.00, 35400.00, 8900.00]
      },
      {
        "name": "药品",
        "type": "bar",
        "data": [890.00, 920.00, 880.00, 1200.00, 2400.00, 600.00]
      },
      {
        "name": "其他",
        "type": "bar",
        "data": [1200.00, 1300.00, 1250.00, 1800.00, 4200.00, 950.00]
      }
    ]
  }
}
```

**ECharts 堆叠柱状图配置：**
```javascript
option = {
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { data: ['饲料', '药品', '其他'] },
  xAxis: { type: 'category', data: data.categories },
  yAxis: { type: 'value' },
  series: data.series.map(s => ({
    name: s.name,
    type: 'bar',
    stack: 'cost',
    data: s.data
  }))
}
```

---

## 四、月度趋势

### 4.1 月度趋势数据

**GET** `/cattle/statistics/monthly-trend?months=12`

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| months | Integer | 否 | 最近多少个月，默认12 |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "month": "2025-06",
      "newCount": 16,
      "soldCount": 0,
      "purchaseAmount": 89500.00,
      "saleAmount": 0,
      "profitAmount": 0,
      "feedCost": 45000.00,
      "medicineCost": 1200.00,
      "otherCost": 5600.00,
      "totalCost": 51800.00
    },
    {
      "month": "2026-04",
      "newCount": 35,
      "soldCount": 56,
      "purchaseAmount": 168700.00,
      "saleAmount": 432000.00,
      "profitAmount": 89500.00,
      "feedCost": 95000.00,
      "medicineCost": 1500.00,
      "otherCost": 12000.00,
      "totalCost": 108500.00
    }
  ]
}
```

**前端展示建议：** 双 Y 轴混合图表
- 左 Y 轴：金额（折线 - 销售额、采购额、利润）
- 右 Y 轴：头数（柱状 - 新增头数、出售头数）
- X 轴：月份

**ECharts 配置示例：**
```javascript
option = {
  tooltip: { trigger: 'axis' },
  legend: { data: ['新增头数', '出售头数', '销售额', '利润', '总成本'] },
  xAxis: { type: 'category', data: data.map(d => d.month) },
  yAxis: [
    { type: 'value', name: '头数', position: 'left' },
    { type: 'value', name: '金额(元)', position: 'right' }
  ],
  series: [
    { name: '新增头数', type: 'bar', yAxisIndex: 0, data: data.map(d => d.newCount) },
    { name: '出售头数', type: 'bar', yAxisIndex: 0, data: data.map(d => d.soldCount) },
    { name: '销售额', type: 'line', yAxisIndex: 1, data: data.map(d => d.saleAmount) },
    { name: '利润', type: 'line', yAxisIndex: 1, data: data.map(d => d.profitAmount) },
    { name: '总成本', type: 'line', yAxisIndex: 1, data: data.map(d => d.totalCost) }
  ]
}
```

---

## 五、排行榜

### 5.1 圈舍综合排行

**GET** `/cattle/statistics/pen-ranking?sortBy=avgProfitPerHead&topN=10`

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sortBy | String | 否 | 排序字段：headCount/totalCost/avgProfitPerHead/avgDailyGain，默认headCount |
| topN | Integer | 否 | 取前N条，默认10 |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "penCode": "5-9",
      "barnName": "5号棚",
      "headCount": 6,
      "totalInvestment": 31104.00,
      "totalFeedCost": 8634.00,
      "totalCost": 67854.00,
      "totalEstimatedValue": 75200.00,
      "totalEstimatedProfit": 7346.00,
      "avgDailyGain": 2.18,
      "avgCostPerHead": 11309.00,
      "avgProfitPerHead": 1224.33
    },
    {
      "penCode": "3-11",
      "barnName": "3号棚",
      "headCount": 56,
      "totalInvestment": 225400.00,
      "totalFeedCost": 35400.00,
      "totalCost": 429128.00,
      "totalEstimatedValue": 462000.00,
      "totalEstimatedProfit": 32872.00,
      "avgDailyGain": 1.98,
      "avgCostPerHead": 7663.00,
      "avgProfitPerHead": 587.00
    }
  ]
}
```

**前端展示建议：** 表格 + 横向柱状图（取前N），可按指标切换排序。

---

### 5.2 单头牛效率排行

**GET** `/cattle/statistics/cattle-efficiency-ranking?sortBy=avgDailyGain&topN=20&asc=false`

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sortBy | String | 否 | 排序字段：avgDailyGain/estimatedProfit/costPerJin |
| topN | Integer | 否 | 取前N条，默认20 |
| asc | Boolean | 否 | 是否升序，默认false（降序） |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "cattleId": 66,
      "earTag": "红6852",
      "penCode": "3-11",
      "arrivalDate": "2025-12-19",
      "daysInFarm": 135,
      "arrivalWeight": 263.00,
      "estimatedWeight": 966.80,
      "weightGain": 703.80,
      "avgDailyGain": 5.10,
      "totalCost": 6066.61,
      "estimatedProfit": 3008.19,
      "costPerJin": 3.69
    }
  ]
}
```

**前端展示建议：**
- 表格展示完整字段
- 提供"日增重Top10"、"预估收益Top10"、"成本最低Top10"、"亏损最严重Top10"等切换标签

---

## 六、预警分析

### 6.1 预警牛只列表（分页）

**GET** `/cattle/statistics/alert-list?alertType=ALL&pageNo=1&pageSize=20`

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| alertType | String | 否 | 预警类型，详见下表，默认ALL |
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认20 |

**预警类型：**

| 类型 | 触发条件 | 业务含义 |
|------|---------|---------|
| ALL | - | 所有预警 |
| READY_TO_SELL | 预估重量 ≥ 1000斤 | 即将出栏，建议安排销售 |
| LOW_GAIN | 在场超60天 且 日增重 < 1.0斤 | 增重缓慢，需关注饲喂 |
| NEGATIVE_PROFIT | 预估收益 < 0 | 预估亏损，需评估处置 |
| LONG_TERM | 60天未称重 | 长期未称重 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "cattleId": 1,
        "earTag": "红8089",
        "penCode": "5-9",
        "arrivalDate": "2025-03-21",
        "daysInFarm": 411,
        "estimatedWeight": 1103.30,
        "avgDailyGain": 2.21,
        "estimatedProfit": 1124.63,
        "alertType": "READY_TO_SELL",
        "alertDesc": "预估重量已达 1103.30 斤，建议安排出栏"
      },
      {
        "cattleId": 5,
        "earTag": "红8940",
        "penCode": "5-9",
        "arrivalDate": "2025-06-02",
        "daysInFarm": 338,
        "estimatedWeight": 1058.70,
        "avgDailyGain": null,
        "estimatedProfit": -2806.17,
        "alertType": "NEGATIVE_PROFIT",
        "alertDesc": "预估收益为负 -2806.17 元"
      }
    ],
    "total": 85
  }
}
```

**前端展示建议：**
- 红色/橙色/黄色不同级别预警标签
- 列表展示，支持按预警类型 Tab 切换
- 每行可点击跳转到牛只详情
- 页面加载时先调用 `/alert-list` 分页查询
- 提供"刷新预警"按钮调用 `/alert-refresh` 重新计算

---

### 6.2 手动刷新预警数据

**POST** `/cattle/statistics/alert-refresh`

**用途：** 全量重新计算所有在栏牛只的预警状态，写入预警表。

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 6.3 一键刷新所有统计数据

**POST** `/cattle/statistics/refresh-all`

**用途：** 一次性刷新仪表盘快照 + 6个图表快照 + 预警数据。前端只需调用这一个接口即可刷新全部统计。

> 注意：此接口会遍历所有在栏牛只逐条计算，耗时较长（1000头约需30-60秒），前端调用时建议加全屏 loading 提示。

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

**前端建议：**
- 统计页面右上角放一个"刷新全部数据"按钮
- 点击后显示 loading + 倒计时提示
- 刷新完成后自动重新加载页面数据

---

## 附：数据刷新机制说明

统计模块中以下接口依赖预计算快照表，查询时直接读表（毫秒级响应）：

| 接口 | 快照表 | 刷新接口 |
|------|--------|---------|
| `GET /dashboard-overview` | `cattle_dashboard_snapshot` | `POST /dashboard-refresh` |
| `GET /weight-distribution-chart` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /cost-composition-pie` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /pen-cost-comparison` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /pen-ranking` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /cattle-efficiency-ranking` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /days-vs-gain-scatter` | `cattle_chart_snapshot` | `POST /refresh-all` |
| `GET /alert-list` | `cattle_alert_record` | `POST /alert-refresh` |

**刷新接口汇总：**

| 接口 | 方法 | 说明 |
|------|------|------|
| `/cattle/statistics/dashboard-refresh` | POST | 仅刷新仪表盘数据 |
| `/cattle/statistics/alert-refresh` | POST | 仅刷新预警数据 |
| `/cattle/statistics/refresh-all` | POST | **一键刷新所有**（仪表盘+6个图表+预警） |

**推荐刷新策略：**
1. 定时任务：每天凌晨 2:00 自动调用 `POST /refresh-all`
2. 手动触发：前端页面提供"刷新数据"按钮，调用 `POST /refresh-all`
3. 事件驱动：录入费用、出售牛只后可选择性触发刷新

**接口性能分类：**

| 类型 | 接口 | 响应时间 |
|------|------|---------|
| 🟢 快照读取 | dashboard-overview, weight-distribution-chart, cost-composition-pie, pen-cost-comparison, pen-ranking, cattle-efficiency-ranking, days-vs-gain-scatter, alert-list | < 50ms |
| 🟢 轻量查询 | status-distribution, barn-head-distribution, arrival-month-distribution, days-in-farm-distribution, monthly-trend, sale-profit-distribution, sale-unit-price-distribution | < 200ms |
| 🔴 重计算 | dashboard-refresh, alert-refresh, refresh-all | 10-60s（后台执行） |

**其他统计接口**（状态分布、月度趋势、出售分析等）只做简单 SQL 分组查询，无需快照，实时响应即可。

---

## 七、销售分析

### 7.1 出售收益分布（饼图）

**GET** `/cattle/statistics/sale-profit-distribution`

**用途：** 看已出售牛只的盈利分布情况。

**响应：**
```json
{
  "code": 0,
  "data": [
    { "name": "高盈利(>2000元)", "value": 80, "percentage": 47.90 },
    { "name": "中盈利(500-2000元)", "value": 65, "percentage": 38.92 },
    { "name": "微盈利(0-500元)", "value": 12, "percentage": 7.19 },
    { "name": "亏损(<0元)", "value": 10, "percentage": 5.99 }
  ]
}
```

**前端展示建议：** 使用绿/浅绿/黄/红不同色系强化"盈亏"印象。

---

### 7.2 出售单价分布（柱状图）

**GET** `/cattle/statistics/sale-unit-price-distribution`

**用途：** 看不同价格档位的出售头数。

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["<10", "10-13", "13-15", "15-17", "17-20", "20-25", ">25"],
    "series": [
      {
        "name": "出售头数",
        "type": "bar",
        "data": [0, 8, 145, 12, 0, 1, 1]
      }
    ]
  }
}
```

---

## 八、关联分析

### 8.1 在场天数 vs 日增重（散点图）

**GET** `/cattle/statistics/days-vs-gain-scatter`

**用途：** 散点图发现日增重与养殖周期的关联模式，找出异常点。

**响应：**
```json
{
  "code": 0,
  "data": {
    "categories": ["在场天数", "日增重(斤)"],
    "series": [
      {
        "name": "牛只散点",
        "type": "scatter",
        "data": [
          [411, 2.21, "红8089"],
          [338, 1.85, "红8940"],
          [314, 2.15, "红8764"],
          [135, 5.10, "红6852"]
        ]
      }
    ]
  }
}
```

**ECharts 配置示例：**
```javascript
option = {
  tooltip: {
    trigger: 'item',
    formatter: params => `耳标号: ${params.data[2]}<br/>在场天数: ${params.data[0]}天<br/>日增重: ${params.data[1]}斤`
  },
  xAxis: { type: 'value', name: '在场天数' },
  yAxis: { type: 'value', name: '日增重(斤)' },
  series: [{
    name: '牛只散点',
    type: 'scatter',
    data: data.series[0].data,
    symbolSize: 8
  }]
}
```

---

## 九、前端页面建议

### 推荐页面结构

```
统计分析
├─ 综合仪表盘 (Dashboard)
│   ├─ 顶部数字卡片 × 6 (来自 /dashboard-overview)
│   ├─ 牛只状态饼图 (/status-distribution)
│   ├─ 月度趋势折线图 (/monthly-trend)
│   └─ 预警牛只快捷入口 (/alert-list)
│
├─ 存栏分析 (Inventory Analysis)
│   ├─ 各棚头数饼图 (/barn-head-distribution)
│   ├─ 重量区间柱状图 (/weight-distribution-chart)
│   ├─ 到场月份柱状图 (/arrival-month-distribution)
│   └─ 在场天数柱状图 (/days-in-farm-distribution)
│
├─ 成本分析 (Cost Analysis)
│   ├─ 成本构成饼图 (/cost-composition-pie)
│   ├─ 各圈成本对比柱状图 (/pen-cost-comparison)
│   └─ 月度成本趋势 (/monthly-trend)
│
├─ 收益分析 (Profit Analysis)
│   ├─ 出售收益分布饼图 (/sale-profit-distribution)
│   ├─ 出售单价分布柱状图 (/sale-unit-price-distribution)
│   └─ 月度销售/利润趋势 (/monthly-trend)
│
├─ 排行榜 (Rankings)
│   ├─ 圈舍综合排行 (/pen-ranking)
│   └─ 单头牛效率排行 (/cattle-efficiency-ranking)
│
└─ 预警中心 (Alert Center)
    └─ 预警牛只列表 (/alert-list)
```

### 推荐技术栈
- **图表库：** ECharts 5.x （免费、功能全） 或 AntV G2/G2Plot
- **UI 框架：** Element Plus / Ant Design Vue / Naive UI
- **数据请求：** axios + Vue 3 Composition API

### 通用图表数据结构说明

`ChartDataRespVO` 是所有柱状/折线图的统一返回结构：
```typescript
interface ChartDataRespVO {
  categories: string[];        // X轴标签
  series: Array<{
    name: string;             // 系列名
    type: 'bar' | 'line' | 'scatter';  // 图表类型
    data: any[];              // 数据列表
  }>;
}
```

`PieChartItemRespVO` 是所有饼图的统一返回结构：
```typescript
interface PieChartItemRespVO {
  name: string;       // 分类名
  value: number;      // 数值
  percentage: number; // 占比(%)
}
```

---

## 十、性能优化建议

部分接口（如 `/dashboard-overview`、`/pen-cost-comparison`、`/cattle-efficiency-ranking`）涉及全量在栏牛只逐条计算，数据量大时建议：

1. **前端：** 添加加载动画 + 数据缓存（同一会话5分钟内不重复请求）
2. **后端：** 后续可加 Redis 缓存（key = 接口名 + 日期，TTL 30 分钟）
3. **业务层：** 大表统计可定时计算后存入汇总表，接口直接读取
