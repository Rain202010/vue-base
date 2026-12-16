# 养牛场成本管理系统 - 需求文档

## 一、项目概述

本系统是一个养牛场牛只成本管理系统，用于跟踪每头牛从入场到出售的全生命周期成本核算，包括饲料、药品、人工、折旧摊销等各项费用的每日记录与汇总，以及预估体重、预估价值、收益分析等功能。

## 二、业务流程分析

### 2.1 核心业务流程

```
牛只入场 → 分配圈号 → 每日成本记录(饲料/药品) → 定期称重 → 预估体重/价值 → 出售/继续养殖
```

### 2.2 数据录入流程

1. **牛只入场登记**：记录耳标号、圈号、到场日期、到场重量、到场价格
2. **每日费用录入**：每天录入各圈的饲料费用、药品费用（按圈均摊到每头牛）
3. **定期称重**：记录称重日期和称重重量
4. **出售登记**：记录出售日期、出售重量、出售单价

## 三、功能模块

### 3.1 牛只管理（存栏管理）

| 字段 | 说明 | 类型 |
|------|------|------|
| 序号 | 自增序号 | Integer |
| 耳标号 | 牛只唯一标识（如：红8089、蓝7527） | String |
| 圈号 | 所在圈舍编号（如：5-9、3-11） | String |
| 到场日期 | 牛只到达牧场的日期 | LocalDate |
| 在场天数 | 从到场日期到当前的天数（自动计算） | Integer |
| 到场重量 | 入场时的体重（斤） | BigDecimal |
| 到场价 | 入场时的购买价格（元） | BigDecimal |
| 最近称重日期 | 最近一次称重的日期 | LocalDate |
| 称重重量 | 最近一次称重的重量（斤） | BigDecimal |
| 预估重量 | 根据日增重预估的当前重量 | BigDecimal |
| 平均每日增重 | 根据称重数据计算的日均增重 | BigDecimal |
| 预估单价 | 根据重量区间对应的单价（元/斤） | BigDecimal |
| 预估价值 | 预估重量 × 预估单价 | BigDecimal |
| 成本合计 | 到场价 + 饲料 + 药品 + 人工 + 折旧摊销 + 其他 | BigDecimal |
| 预估收益 | 预估价值 - 成本合计 | BigDecimal |

### 3.2 出售管理

| 字段 | 说明 | 类型 |
|------|------|------|
| 耳标号 | 牛只唯一标识 | String |
| 圈号 | 出售前所在圈号 | String |
| 到场日期 | 入场日期 | LocalDate |
| 出售日期 | 出售日期 | LocalDate |
| 到场重量 | 入场重量（斤） | BigDecimal |
| 到场价 | 入场价格（元） | BigDecimal |
| 最近称重日期 | 出售前最近称重日期 | LocalDate |
| 称重重量 | 出售前最近称重重量 | BigDecimal |
| 出售重量 | 实际出售重量（斤） | BigDecimal |
| 出售单价 | 出售单价（元/斤） | BigDecimal |
| 售出价值 | 出售重量 × 出售单价 | BigDecimal |
| 成本合计 | 养殖期间总成本 | BigDecimal |
| 收益 | 售出价值 - 成本合计 | BigDecimal |

### 3.3 每日费用录入

#### 3.3.1 饲料费用
- 按**圈号**录入每日饲料总费用
- 系统自动按该圈当前存栏头数**均摊**到每头牛
- 字段：日期、圈号、饲料费用、当前头数、均摊金额

#### 3.3.2 药品费用
- 按**全场**录入药品总费用
- 系统自动按全场总存栏头数**均摊**到每头牛
- 字段：日期、药品费用、总头数、均摊金额

#### 3.3.3 人工费用
- 按月或按日分摊到每头牛（截止到某日期的合计）

#### 3.3.4 折旧摊销
- 固定资产折旧按月或按日分摊到每头牛

#### 3.3.5 其他费用
- 其他杂项费用的分摊

### 3.4 预估变量配置

#### 3.4.1 预估单价配置（按重量区间）
| 重量区间（斤） | 单价（元/斤） |
|---------------|--------------|
| 100 ~ 200 | 23 |
| 200 ~ 300 | 21 |
| 300 ~ 400 | 19 |
| 400 ~ 500 | 16.5 |
| 500 ~ 600 | 15 |
| 600 ~ 700 | 14 |
| 700 ~ 800 | 13 |
| 800 ~ 900 | 12 |
| 900 ~ 1000 | 11.5 |
| 1000 ~ 出栏 | 11 |

#### 3.4.2 预估日增重
- 全场统一配置的预估日增重值（当前为 2.15 斤/天）

### 3.5 各圈汇总

按圈号汇总展示：
- 圈号、到场时间、到场均重、到场均价、头数
- 预估均重、平均成本、重量区间分布

### 3.6 存栏分析

按不同维度分析存栏情况：
- 按到场时间（月份）分布统计
- 按重量区间分布统计
- 各区间头数统计

### 3.7 圈号管理

系统支持的圈号列表（共48个圈）：
- 1号棚：1-1 ~ 1-12
- 2号棚：2-1 ~ 2-12
- 3号棚：3-1 ~ 3-12
- 5号棚：5-1 ~ 5-12

## 四、核心计算逻辑

### 4.1 预估重量计算
```
预估重量 = 最近称重重量 + (当前日期 - 最近称重日期) × 平均每日增重
```
如果没有称重记录：
```
预估重量 = 到场重量 + 在场天数 × 预估日增重(全场配置值)
```

### 4.2 预估单价确定
根据预估重量落入的重量区间，查找对应的单价。

### 4.3 预估价值计算
```
预估价值 = 预估重量 × 预估单价
```

### 4.4 成本合计计算
```
成本合计 = 到场价 + 饲料费用累计 + 药品费用累计 + 人工费用累计 + 折旧摊销累计 + 其他费用累计
```

### 4.5 预估收益计算
```
预估收益 = 预估价值 - 成本合计
```

### 4.6 饲料费用均摊
```
每头牛当日饲料费 = 该圈当日饲料总费用 / 该圈当日存栏头数
```

### 4.7 药品费用均摊
```
每头牛当日药品费 = 当日全场药品总费用 / 全场当日存栏总头数
```

## 五、模块名称

**jyan-module-cattle** — 养牛场成本管理模块

## 六、数据库表设计

### 6.1 cattle_info（牛只基本信息表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| ear_tag | varchar(50) | 耳标号 |
| pen_id | bigint | 圈号ID |
| arrival_date | date | 到场日期 |
| arrival_weight | decimal(10,2) | 到场重量(斤) |
| arrival_price | decimal(10,2) | 到场价格(元) |
| status | tinyint | 状态：0在栏 1已出售 2死亡 |
| remark | varchar(500) | 备注 |

### 6.2 cattle_pen（圈舍信息表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| pen_code | varchar(20) | 圈号编码（如5-9） |
| barn_name | varchar(50) | 棚舍名称 |
| capacity | int | 容量 |
| status | tinyint | 状态：0启用 1停用 |

### 6.3 cattle_weight_record（称重记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| cattle_id | bigint | 牛只ID |
| weigh_date | date | 称重日期 |
| weight | decimal(10,2) | 称重重量(斤) |
| remark | varchar(500) | 备注 |

### 6.4 cattle_daily_feed_cost（每日饲料费用表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| cost_date | date | 费用日期 |
| pen_id | bigint | 圈号ID |
| total_amount | decimal(10,2) | 饲料总费用 |
| head_count | int | 当日头数 |
| per_head_amount | decimal(10,4) | 每头均摊金额 |

### 6.5 cattle_daily_medicine_cost（每日药品费用表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| cost_date | date | 费用日期 |
| total_amount | decimal(10,2) | 药品总费用 |
| total_head_count | int | 全场总头数 |
| per_head_amount | decimal(10,4) | 每头均摊金额 |

### 6.6 cattle_other_cost（其他费用表 - 人工/折旧/其他）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| cost_date | date | 费用日期 |
| cost_type | tinyint | 费用类型：1人工 2折旧摊销 3其他 |
| total_amount | decimal(10,2) | 总费用 |
| total_head_count | int | 全场总头数 |
| per_head_amount | decimal(10,4) | 每头均摊金额 |

### 6.7 cattle_sale_record（出售记录表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| cattle_id | bigint | 牛只ID |
| sale_date | date | 出售日期 |
| sale_weight | decimal(10,2) | 出售重量(斤) |
| sale_unit_price | decimal(10,2) | 出售单价(元/斤) |
| sale_total_price | decimal(10,2) | 售出总价(元) |
| total_cost | decimal(10,2) | 总成本(元) |
| profit | decimal(10,2) | 收益(元) |
| remark | varchar(500) | 备注 |

### 6.8 cattle_price_config（预估单价配置表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| weight_min | decimal(10,2) | 重量下限(斤) |
| weight_max | decimal(10,2) | 重量上限(斤)，null表示无上限 |
| unit_price | decimal(10,2) | 单价(元/斤) |
| sort | int | 排序 |

### 6.9 cattle_global_config（全局配置表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | bigint | 主键 |
| config_key | varchar(50) | 配置键 |
| config_value | varchar(200) | 配置值 |
| remark | varchar(500) | 说明 |

## 七、接口设计

### 7.1 牛只管理
- `POST /admin-api/cattle/info/create` - 新增牛只
- `PUT /admin-api/cattle/info/update` - 修改牛只信息
- `DELETE /admin-api/cattle/info/delete` - 删除牛只
- `GET /admin-api/cattle/info/get` - 获取牛只详情
- `GET /admin-api/cattle/info/page` - 分页查询存栏列表
- `GET /admin-api/cattle/info/list-by-pen` - 按圈号查询牛只列表

### 7.2 圈舍管理
- `POST /admin-api/cattle/pen/create` - 新增圈舍
- `PUT /admin-api/cattle/pen/update` - 修改圈舍
- `DELETE /admin-api/cattle/pen/delete` - 删除圈舍
- `GET /admin-api/cattle/pen/list` - 查询所有圈舍
- `GET /admin-api/cattle/pen/summary` - 各圈汇总统计

### 7.3 称重管理
- `POST /admin-api/cattle/weight/create` - 新增称重记录
- `PUT /admin-api/cattle/weight/update` - 修改称重记录
- `DELETE /admin-api/cattle/weight/delete` - 删除称重记录
- `GET /admin-api/cattle/weight/list` - 查询称重记录

### 7.4 费用录入
- `POST /admin-api/cattle/cost/feed/create` - 录入饲料费用
- `POST /admin-api/cattle/cost/medicine/create` - 录入药品费用
- `POST /admin-api/cattle/cost/other/create` - 录入其他费用（人工/折旧/其他）
- `GET /admin-api/cattle/cost/feed/list` - 查询饲料费用记录
- `GET /admin-api/cattle/cost/medicine/list` - 查询药品费用记录
- `GET /admin-api/cattle/cost/other/list` - 查询其他费用记录
- `GET /admin-api/cattle/cost/summary` - 查询某头牛的成本汇总

### 7.5 出售管理
- `POST /admin-api/cattle/sale/create` - 登记出售
- `PUT /admin-api/cattle/sale/update` - 修改出售记录
- `GET /admin-api/cattle/sale/page` - 分页查询出售记录
- `GET /admin-api/cattle/sale/get` - 获取出售详情

### 7.6 配置管理
- `POST /admin-api/cattle/config/price/create` - 新增价格区间配置
- `PUT /admin-api/cattle/config/price/update` - 修改价格区间配置
- `DELETE /admin-api/cattle/config/price/delete` - 删除价格区间配置
- `GET /admin-api/cattle/config/price/list` - 查询价格区间配置列表
- `PUT /admin-api/cattle/config/global/update` - 修改全局配置（如预估日增重）
- `GET /admin-api/cattle/config/global/list` - 查询全局配置

### 7.7 统计分析
- `GET /admin-api/cattle/analysis/pen-summary` - 各圈汇总
- `GET /admin-api/cattle/analysis/weight-distribution` - 重量区间分布
- `GET /admin-api/cattle/analysis/arrival-month-distribution` - 到场月份分布
- `GET /admin-api/cattle/analysis/profit-overview` - 收益概览

## 八、技术方案

- 模块名：`jyan-module-cattle`
- 包路径：`com.jyan.module.cattle`
- 错误码段：`1-010-000-000`
- 遵循项目现有架构：controller → service → dal(mapper + dataobject)
- 使用 MyBatis-Plus + LambdaQueryChainWrapper
- 枚举值放入 enums 目录
- LocalDate/LocalDateTime 字段使用 @JsonFormat 注解
