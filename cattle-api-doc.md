# 养牛场成本管理系统 - 接口文档

> 基础路径：`/admin-api`  
> 认证方式：Bearer Token（Header: `Authorization: Bearer {token}`）  
> 通用响应格式：`{ "code": 0, "msg": "success", "data": ... }`

---

## 一、牛只管理

### 1.1 新增牛只

**POST** `/cattle/info/create`

**请求体：**
```json
{
  "earTag": "红8089",
  "penId": 1,
  "arrivalDate": "2025-03-21",
  "arrivalWeight": 198.00,
  "arrivalPrice": 2568.00,
  "remark": "备注"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| earTag | String | 是 | 耳标号 |
| penId | Long | 是 | 圈号ID |
| arrivalDate | String | 是 | 到场日期(yyyy-MM-dd) |
| arrivalWeight | BigDecimal | 是 | 到场重量(斤) |
| arrivalPrice | BigDecimal | 是 | 到场价格(元) |
| remark | String | 否 | 备注 |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

---

### 1.2 修改牛只信息

**PUT** `/cattle/info/update`

**请求体：**
```json
{
  "id": 1,
  "earTag": "红8089",
  "penId": 2,
  "arrivalDate": "2025-03-21",
  "arrivalWeight": 200.00,
  "arrivalPrice": 2600.00,
  "status": 0,
  "remark": "转圈"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 牛只ID |
| earTag | String | 否 | 耳标号 |
| penId | Long | 否 | 圈号ID |
| arrivalDate | String | 否 | 到场日期 |
| arrivalWeight | BigDecimal | 否 | 到场重量 |
| arrivalPrice | BigDecimal | 否 | 到场价格 |
| status | Integer | 否 | 状态：0在栏 1已出售 2死亡 |
| remark | String | 否 | 备注 |

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 1.3 删除牛只

**DELETE** `/cattle/info/delete?id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 牛只ID |

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 1.4 获取牛只详情

**GET** `/cattle/info/get?id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 牛只ID |

**响应：**
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "earTag": "红8089",
    "penId": 46,
    "penCode": "5-9",
    "arrivalDate": "2025-03-21",
    "daysInFarm": 411,
    "arrivalWeight": 198.00,
    "arrivalPrice": 2568.00,
    "lastWeighDate": "2026-03-05",
    "lastWeighWeight": 970.00,
    "estimatedWeight": 1103.30,
    "avgDailyGain": 2.21,
    "estimatedUnitPrice": 11.00,
    "estimatedValue": 12136.30,
    "totalCost": 11011.67,
    "feedCostTotal": 6181.73,
    "medicineCostTotal": 205.34,
    "laborCostTotal": 399.79,
    "depreciationCostTotal": 538.80,
    "otherCostTotal": 224.50,
    "estimatedProfit": 1124.63,
    "status": 0,
    "remark": null,
    "createTime": "2025-03-21 10:00:00"
  }
}
```

---

### 1.5 分页查询存栏列表

**GET** `/cattle/info/page`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认10 |
| earTag | String | 否 | 耳标号（模糊查询） |
| penId | Long | 否 | 圈号ID |
| status | Integer | 否 | 状态：0在栏 1已出售 2死亡 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "earTag": "红8089",
        "penCode": "5-9",
        "arrivalDate": "2025-03-21",
        "daysInFarm": 411,
        "arrivalWeight": 198.00,
        "estimatedWeight": 1103.30,
        "estimatedValue": 12136.30,
        "totalCost": 11011.67,
        "estimatedProfit": 1124.63,
        "status": 0
      }
    ],
    "total": 1141
  }
}
```

---

### 1.6 按圈号查询牛只列表

**GET** `/cattle/info/list-by-pen?penId=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| penId | Long | 是 | 圈号ID |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "earTag": "红8089",
      "penId": 46,
      "arrivalDate": "2025-03-21",
      "arrivalWeight": 198.00,
      "arrivalPrice": 2568.00,
      "status": 0
    }
  ]
}
```


---

## 二、圈舍管理

### 2.1 新增圈舍

**POST** `/cattle/pen/create`

**请求体：**
```json
{
  "penCode": "6-1",
  "barnName": "6号棚",
  "capacity": 50,
  "status": 0,
  "remark": "新建圈舍"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| penCode | String | 是 | 圈号编码（如5-9） |
| barnName | String | 否 | 棚舍名称 |
| capacity | Integer | 否 | 容量 |
| status | Integer | 否 | 状态：0启用 1停用 |
| remark | String | 否 | 备注 |

**响应：**
```json
{
  "code": 0,
  "data": 49
}
```

---

### 2.2 修改圈舍

**PUT** `/cattle/pen/update`

**请求体：**
```json
{
  "id": 49,
  "penCode": "6-1",
  "barnName": "6号棚",
  "capacity": 60,
  "status": 0
}
```

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 2.3 删除圈舍

**DELETE** `/cattle/pen/delete?id=49`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 圈舍ID |

> 注意：圈舍下存在在栏牛只时无法删除

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 2.4 查询所有圈舍

**GET** `/cattle/pen/list`

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "penCode": "1-1",
      "barnName": "1号棚",
      "capacity": null,
      "status": 0,
      "remark": null
    },
    {
      "id": 2,
      "penCode": "1-2",
      "barnName": "1号棚",
      "capacity": null,
      "status": 0,
      "remark": null
    }
  ]
}
```

---

### 2.5 获取圈舍详情

**GET** `/cattle/pen/get?id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 圈舍ID |

**响应：**
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "penCode": "1-1",
    "barnName": "1号棚",
    "capacity": null,
    "status": 0,
    "remark": null
  }
}
```

---

## 三、称重管理

### 3.1 新增称重记录

**POST** `/cattle/weight/create`

**请求体：**
```json
{
  "cattleId": 1,
  "weighDate": "2026-03-05",
  "weight": 970.00,
  "remark": "定期称重"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cattleId | Long | 是 | 牛只ID |
| weighDate | String | 是 | 称重日期(yyyy-MM-dd) |
| weight | BigDecimal | 是 | 称重重量(斤) |
| remark | String | 否 | 备注 |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

---

### 3.2 删除称重记录

**DELETE** `/cattle/weight/delete?id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 记录ID |

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 3.3 查询称重记录

**GET** `/cattle/weight/list?cattleId=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cattleId | Long | 是 | 牛只ID |

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "cattleId": 1,
      "weighDate": "2026-03-05",
      "weight": 970.00,
      "remark": "定期称重"
    },
    {
      "id": 2,
      "cattleId": 1,
      "weighDate": "2026-01-18",
      "weight": 850.00,
      "remark": null
    }
  ]
}
```


---

## 四、费用管理

### 4.1 录入饲料费用

**POST** `/cattle/cost/feed/create`

> 按圈录入当日饲料总费用，系统自动按该圈在栏头数均摊

**请求体：**
```json
{
  "costDate": "2026-04-01",
  "penId": 46,
  "totalAmount": 100.00
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| costDate | String | 是 | 费用日期(yyyy-MM-dd) |
| penId | Long | 是 | 圈号ID |
| totalAmount | BigDecimal | 是 | 饲料总费用(元) |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

> 系统自动计算：`perHeadAmount = totalAmount / 该圈当前在栏头数`

---

### 4.2 录入药品费用

**POST** `/cattle/cost/medicine/create`

> 按全场录入当日药品总费用，系统自动按全场总头数均摊

**请求体：**
```json
{
  "costDate": "2026-05-04",
  "totalAmount": 1500.00
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| costDate | String | 是 | 费用日期(yyyy-MM-dd) |
| totalAmount | BigDecimal | 是 | 药品总费用(元) |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

> 系统自动计算：`perHeadAmount = totalAmount / 全场在栏总头数`

---

### 4.3 录入其他费用（人工/折旧/其他）

**POST** `/cattle/cost/other/create`

**请求体：**
```json
{
  "costDate": "2026-04-30",
  "costType": 1,
  "totalAmount": 5000.00
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| costDate | String | 是 | 费用日期(yyyy-MM-dd) |
| costType | Integer | 是 | 费用类型：1人工 2折旧摊销 3其他 |
| totalAmount | BigDecimal | 是 | 总费用(元) |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

---

### 4.4 分页查询饲料费用

**GET** `/cattle/cost/feed/page`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认10 |
| penId | Long | 否 | 圈号ID |
| startDate | String | 否 | 开始日期(yyyy-MM-dd) |
| endDate | String | 否 | 结束日期(yyyy-MM-dd) |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "costDate": "2026-04-01",
        "penId": 46,
        "totalAmount": 100.00,
        "headCount": 6,
        "perHeadAmount": 16.6667
      }
    ],
    "total": 100
  }
}
```

---

### 4.5 分页查询药品费用

**GET** `/cattle/cost/medicine/page`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认10 |
| startDate | String | 否 | 开始日期(yyyy-MM-dd) |
| endDate | String | 否 | 结束日期(yyyy-MM-dd) |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "costDate": "2026-05-04",
        "totalAmount": 1500.00,
        "totalHeadCount": 1141,
        "perHeadAmount": 1.3146
      }
    ],
    "total": 50
  }
}
```

---

### 4.6 分页查询其他费用

**GET** `/cattle/cost/other/page`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认10 |
| startDate | String | 否 | 开始日期(yyyy-MM-dd) |
| endDate | String | 否 | 结束日期(yyyy-MM-dd) |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "costDate": "2026-04-30",
        "costType": 1,
        "totalAmount": 5000.00,
        "totalHeadCount": 1141,
        "perHeadAmount": 4.3821
      }
    ],
    "total": 30
  }
}
```


---

## 五、出售管理

### 5.1 登记出售

**POST** `/cattle/sale/create`

> 登记出售后，系统自动计算收益并将牛只状态改为"已出售"

**请求体：**
```json
{
  "cattleId": 4,
  "saleDate": "2026-04-11",
  "saleWeight": 514.34,
  "saleUnitPrice": 15.00,
  "remark": "正常出栏"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| cattleId | Long | 是 | 牛只ID |
| saleDate | String | 是 | 出售日期(yyyy-MM-dd) |
| saleWeight | BigDecimal | 是 | 出售重量(斤) |
| saleUnitPrice | BigDecimal | 是 | 出售单价(元/斤) |
| remark | String | 否 | 备注 |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

> 系统自动计算：
> - `saleTotalPrice = saleWeight × saleUnitPrice`
> - `totalCost` = 该牛从入场到出售的所有成本累计
> - `profit = saleTotalPrice - totalCost`

---

### 5.2 分页查询出售记录

**GET** `/cattle/sale/page`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pageNo | Integer | 否 | 页码，默认1 |
| pageSize | Integer | 否 | 每页条数，默认10 |
| earTag | String | 否 | 耳标号（模糊查询） |
| penId | Long | 否 | 圈号ID |
| startDate | String | 否 | 出售开始日期(yyyy-MM-dd) |
| endDate | String | 否 | 出售结束日期(yyyy-MM-dd) |

**响应：**
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "cattleId": 4,
        "earTag": "红6725",
        "penCode": "5-5",
        "arrivalDate": "2025-11-03",
        "arrivalWeight": 292.50,
        "arrivalPrice": 4242.00,
        "saleDate": "2026-04-11",
        "saleWeight": 514.34,
        "saleUnitPrice": 15.00,
        "saleTotalPrice": 7715.10,
        "totalCost": 6716.66,
        "profit": 998.44,
        "remark": "正常出栏",
        "createTime": "2026-04-11 15:30:00"
      }
    ],
    "total": 167
  }
}
```

---

### 5.3 获取出售详情

**GET** `/cattle/sale/get?id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 出售记录ID |

**响应：** 同5.2中单条记录格式

---

## 六、配置管理

### 6.1 新增价格区间配置

**POST** `/cattle/config/price/create`

**请求体：**
```json
{
  "weightMin": 100.00,
  "weightMax": 200.00,
  "unitPrice": 23.00,
  "sort": 1
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| weightMin | BigDecimal | 是 | 重量下限(斤) |
| weightMax | BigDecimal | 否 | 重量上限(斤)，null表示无上限 |
| unitPrice | BigDecimal | 是 | 单价(元/斤) |
| sort | Integer | 否 | 排序 |

**响应：**
```json
{
  "code": 0,
  "data": 1
}
```

---

### 6.2 修改价格区间配置

**PUT** `/cattle/config/price/update`

**请求体：**
```json
{
  "id": 1,
  "weightMin": 100.00,
  "weightMax": 200.00,
  "unitPrice": 24.00,
  "sort": 1
}
```

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 6.3 删除价格区间配置

**DELETE** `/cattle/config/price/delete?id=1`

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 6.4 查询价格区间配置列表

**GET** `/cattle/config/price/list`

**响应：**
```json
{
  "code": 0,
  "data": [
    { "id": 1, "weightMin": 100.00, "weightMax": 200.00, "unitPrice": 23.00, "sort": 1 },
    { "id": 2, "weightMin": 200.00, "weightMax": 300.00, "unitPrice": 21.00, "sort": 2 },
    { "id": 3, "weightMin": 300.00, "weightMax": 400.00, "unitPrice": 19.00, "sort": 3 },
    { "id": 4, "weightMin": 400.00, "weightMax": 500.00, "unitPrice": 16.50, "sort": 4 },
    { "id": 5, "weightMin": 500.00, "weightMax": 600.00, "unitPrice": 15.00, "sort": 5 },
    { "id": 6, "weightMin": 600.00, "weightMax": 700.00, "unitPrice": 14.00, "sort": 6 },
    { "id": 7, "weightMin": 700.00, "weightMax": 800.00, "unitPrice": 13.00, "sort": 7 },
    { "id": 8, "weightMin": 800.00, "weightMax": 900.00, "unitPrice": 12.00, "sort": 8 },
    { "id": 9, "weightMin": 900.00, "weightMax": 1000.00, "unitPrice": 11.50, "sort": 9 },
    { "id": 10, "weightMin": 1000.00, "weightMax": null, "unitPrice": 11.00, "sort": 10 }
  ]
}
```

---

### 6.5 修改全局配置

**PUT** `/cattle/config/global/update`

**请求体：**
```json
{
  "id": 1,
  "configValue": "2.30",
  "remark": "预估日增重调整为2.3斤/天"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | Long | 是 | 配置ID |
| configValue | String | 是 | 配置值 |
| remark | String | 否 | 说明 |

**响应：**
```json
{
  "code": 0,
  "data": true
}
```

---

### 6.6 查询全局配置列表

**GET** `/cattle/config/global/list`

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "configKey": "estimated_daily_gain",
      "configValue": "2.15",
      "remark": "预估日增重(斤/天)"
    }
  ]
}
```


---

## 七、统计分析

### 7.1 各圈汇总

**GET** `/cattle/analysis/pen-summary`

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "penCode": "1-1",
      "headCount": 35,
      "avgArrivalWeight": 248,
      "avgArrivalPrice": 4822,
      "avgEstimatedWeight": 317,
      "avgCost": 5101,
      "weightRange": "300-400"
    },
    {
      "penCode": "3-11",
      "headCount": 56,
      "avgArrivalWeight": 269,
      "avgArrivalPrice": 4025,
      "avgEstimatedWeight": 640,
      "avgCost": 7663,
      "weightRange": "600-700"
    },
    {
      "penCode": "5-9",
      "headCount": 6,
      "avgArrivalWeight": 304,
      "avgArrivalPrice": 5184,
      "avgEstimatedWeight": 896,
      "avgCost": 11309,
      "weightRange": "800-900"
    }
  ]
}
```

---

### 7.2 重量区间分布

**GET** `/cattle/analysis/weight-distribution`

**响应：**
```json
{
  "code": 0,
  "data": [
    { "weightRange": "0-300", "headCount": 228, "avgWeight": 262.71 },
    { "weightRange": "300-400", "headCount": 327, "avgWeight": 332.82 },
    { "weightRange": "400-500", "headCount": 255, "avgWeight": 462.43 },
    { "weightRange": "500-600", "headCount": 223, "avgWeight": 537.43 },
    { "weightRange": "600-700", "headCount": 102, "avgWeight": 622.50 },
    { "weightRange": "700-800", "headCount": 0, "avgWeight": null },
    { "weightRange": "800-900", "headCount": 6, "avgWeight": 896.00 },
    { "weightRange": "900-1000", "headCount": 0, "avgWeight": null },
    { "weightRange": "1000以上", "headCount": 0, "avgWeight": null }
  ]
}
```

---

## 八、错误码

| 错误码 | 说明 |
|--------|------|
| 1010001001 | 牛只不存在 |
| 1010001002 | 耳标号已存在 |
| 1010001003 | 牛只已出售，无法操作 |
| 1010001004 | 牛只已死亡，无法操作 |
| 1010002001 | 圈舍不存在 |
| 1010002002 | 圈号编码已存在 |
| 1010002003 | 圈舍下存在牛只，无法删除 |
| 1010003001 | 称重记录不存在 |
| 1010004001 | 饲料费用记录不存在 |
| 1010004002 | 药品费用记录不存在 |
| 1010004003 | 其他费用记录不存在 |
| 1010004004 | 该圈该日期的饲料费用已录入 |
| 1010004005 | 该日期的药品费用已录入 |
| 1010005001 | 出售记录不存在 |
| 1010005002 | 牛只不在栏，无法出售 |
| 1010006001 | 价格配置不存在 |
| 1010006002 | 全局配置不存在 |
| 1010006003 | 价格区间存在重叠 |

---

## 九、枚举值说明

### 牛只状态 (status)
| 值 | 说明 |
|----|------|
| 0 | 在栏 |
| 1 | 已出售 |
| 2 | 死亡 |

### 圈舍状态 (status)
| 值 | 说明 |
|----|------|
| 0 | 启用 |
| 1 | 停用 |

### 费用类型 (costType)
| 值 | 说明 |
|----|------|
| 1 | 人工 |
| 2 | 折旧摊销 |
| 3 | 其他 |

---

## 十、核心计算逻辑说明

### 预估重量
- 有称重记录：`预估重量 = 最近称重重量 + (当前日期 - 称重日期) × 平均每日增重`
- 无称重记录：`预估重量 = 到场重量 + 在场天数 × 全局预估日增重(默认2.15)`

### 平均每日增重
```
平均每日增重 = (最近称重重量 - 到场重量) / (称重日期 - 到场日期)
```

### 预估单价
根据预估重量落入的重量区间，查找对应的单价配置。

### 成本合计
```
成本合计 = 到场价 + 饲料费用累计 + 药品费用累计 + 人工费用累计 + 折旧摊销累计 + 其他费用累计
```

### 预估收益
```
预估收益 = 预估价值(预估重量 × 预估单价) - 成本合计
```

### 饲料费用均摊
```
每头牛当日饲料费 = 该圈当日饲料总费用 / 该圈当日在栏头数
```

### 药品费用均摊
```
每头牛当日药品费 = 当日全场药品总费用 / 全场当日在栏总头数
```
