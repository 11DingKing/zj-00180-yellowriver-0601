export const CASE_STATUS = {
  filing: { label: '立案', color: 'blue' },
  assigned: { label: '分案', color: 'cyan' },
  hearing: { label: '审理中', color: 'gold' },
  judgment: { label: '裁判', color: 'purple' },
  restoration: { label: '修复执行', color: 'orange' },
  completed: { label: '已完成', color: 'green' },
  closed: { label: '已结案', color: 'default' },
}

export const CASE_TYPES = {
  water_pollution: { label: '水污染', color: 'blue' },
  soil_pollution: { label: '土壤污染', color: 'orange' },
  air_pollution: { label: '大气污染', color: 'cyan' },
  illegal_mining: { label: '非法采矿', color: 'gold' },
  deforestation: { label: '滥伐林木', color: 'green' },
  wildlife_protection: { label: '野生动物保护', color: 'purple' },
  wetland_destruction: { label: '湿地破坏', color: 'teal' },
  other: { label: '其他', color: 'default' },
}

export const CLUE_STATUS = {
  pending: { label: '待处理', color: 'red' },
  reviewing: { label: '审核中', color: 'orange' },
  transferred: { label: '已移送', color: 'blue' },
  filed: { label: '已立案', color: 'green' },
  rejected: { label: '不予立案', color: 'default' },
}

export const RESTORATION_STATUS = {
  pending: { label: '待履行', color: 'orange' },
  in_progress: { label: '履行中', color: 'blue' },
  completed: { label: '已完成', color: 'green' },
  overdue: { label: '已逾期', color: 'red' },
  verified: { label: '已验收', color: 'purple' },
}

export const COURT_TYPES = {
  circuit: { label: '巡回法庭', color: 'blue' },
  nsbd: { label: '南水北调法院', color: 'green' },
  local: { label: '地方法院', color: 'default' },
}

export const PROTECTION_TYPES = {
  endangered_species: { label: '濒危物种', color: 'red' },
  wetland: { label: '湿地', color: 'cyan' },
  forest: { label: '森林', color: 'green' },
  water_source: { label: '水源地', color: 'blue' },
  cultural_relic: { label: '文物古迹', color: 'purple' },
}

export const PROTECTION_LEVELS = {
  national: { label: '国家级', color: 'red' },
  provincial: { label: '省级', color: 'orange' },
  municipal: { label: '市级', color: 'blue' },
}

export const PROTECTION_STATUS = {
  protected: { label: '保护良好', color: 'green' },
  endangered: { label: '受到威胁', color: 'orange' },
  damaged: { label: '已遭破坏', color: 'red' },
}

export const MONITORING_TYPES = {
  water_quality: { label: '水质监测', color: 'blue' },
  air_quality: { label: '空气质量', color: 'cyan' },
  soil: { label: '土壤监测', color: 'orange' },
  biodiversity: { label: '生物多样性', color: 'green' },
  wetland: { label: '湿地监测', color: 'teal' },
}

export const MONITORING_LEVELS = {
  excellent: { label: '优', color: 'green' },
  good: { label: '良', color: 'lime' },
  moderate: { label: '中', color: 'gold' },
  poor: { label: '差', color: 'orange' },
  severe: { label: '重度污染', color: 'red' },
}

export const WARNING_TYPES = {
  restoration_overdue: { label: '修复逾期', color: 'red' },
  monitoring_abnormal: { label: '监测异常', color: 'orange' },
  clue_pending: { label: '线索待处理', color: 'blue' },
}

export const WARNING_LEVELS = {
  high: { label: '高', color: 'red' },
  medium: { label: '中', color: 'orange' },
  low: { label: '低', color: 'green' },
}

export const ROLE_LABELS = {
  admin: { label: '系统管理员', color: 'red' },
  judge: { label: '法官', color: 'blue' },
  collaborator: { label: '协作部门', color: 'green' },
}
