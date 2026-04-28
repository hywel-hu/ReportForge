import type { Template } from '../types';

export const defaultTemplates: Omit<Template, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'preset-it-incident',
    name: 'IT故障处理报告',
    description: '适用于服务器故障、网络异常、系统宕机等IT事件',
    icon: '🖥️',
    category: 'it',
    version: '1.0',
    sections: [
      {
        id: 'sec-basic',
        title: '基本信息',
        layout: 'form',
        fields: [
          { id: 'f-title', type: 'text', label: '故障标题', required: true, layout: { width: 'full', order: 0 }, placeholder: '简要描述故障现象' },
          { id: 'f-level', type: 'select', label: '严重等级', required: true, layout: { width: 'half', order: 1 }, options: [{ label: 'P0-紧急', value: 'p0' }, { label: 'P1-高', value: 'p1' }, { label: 'P2-中', value: 'p2' }, { label: 'P3-低', value: 'p3' }] },
          { id: 'f-type', type: 'select', label: '故障类型', required: true, layout: { width: 'half', order: 2 }, options: [{ label: '服务器', value: 'server' }, { label: '网络', value: 'network' }, { label: '数据库', value: 'database' }, { label: '应用服务', value: 'app' }] },
          { id: 'f-discover-time', type: 'datetime', label: '发现时间', required: true, layout: { width: 'half', order: 3 } },
          { id: 'f-reporter', type: 'person', label: '报告人', required: true, layout: { width: 'half', order: 4 } },
          { id: 'f-affected', type: 'text', label: '影响范围', required: false, layout: { width: 'full', order: 5 }, placeholder: '受影响的系统/用户/业务' },
        ],
      },
      {
        id: 'sec-analysis',
        title: '问题分析',
        layout: 'wizard',
        fields: [
          { id: 'f-phenomenon', type: 'richtext', label: '故障现象描述', required: true, layout: { width: 'full', order: 0 }, placeholder: '详细描述故障的具体表现' },
          { id: 'f-root-cause', type: 'richtext', label: '根本原因分析', required: true, layout: { width: 'full', order: 1 }, placeholder: '分析故障的根本原因' },
          { id: 'f-timeline', type: 'richtext', label: '故障时间线', required: false, layout: { width: 'full', order: 2 }, placeholder: '按时间顺序记录关键节点' },
        ],
      },
      {
        id: 'sec-action',
        title: '处理步骤',
        layout: 'wizard',
        fields: [
          { id: 'f-handler', type: 'person', label: '处理人', required: true, layout: { width: 'half', order: 0 } },
          { id: 'f-start-time', type: 'datetime', label: '开始处理时间', required: true, layout: { width: 'half', order: 1 } },
          { id: 'f-end-time', type: 'datetime', label: '恢复时间', required: false, layout: { width: 'half', order: 2 } },
          { id: 'f-duration', type: 'text', label: '故障持续时长', required: false, layout: { width: 'half', order: 3 }, placeholder: '如：2小时30分钟' },
          { id: 'f-steps', type: 'richtext', label: '详细处理步骤', required: true, layout: { width: 'full', order: 4 }, placeholder: '逐步记录处理过程' },
        ],
      },
      {
        id: 'sec-result',
        title: '结果与建议',
        layout: 'form',
        fields: [
          { id: 'f-result', type: 'select', label: '处理结果', required: true, layout: { width: 'half', order: 0 }, options: [{ label: '已恢复', value: 'resolved' }, { label: '部分恢复', value: 'partial' }, { label: '未恢复', value: 'unresolved' }, { label: '临时方案', value: 'workaround' }] },
          { id: 'f-verification', type: 'richtext', label: '验证结果', required: false, layout: { width: 'full', order: 1 }, placeholder: '描述恢复后的验证情况' },
          { id: 'f-prevention', type: 'richtext', label: '预防措施建议', required: false, layout: { width: 'full', order: 2 }, placeholder: '为防止类似故障再次发生提出的建议' },
        ],
      },
    ],
  },
  {
    id: 'preset-bug-fix',
    name: 'Bug修复报告',
    description: '适用于软件缺陷发现、定位、修复和验证的完整记录',
    icon: '🐛',
    category: 'bug',
    version: '1.0',
    sections: [
      {
        id: 'sec-basic',
        title: '缺陷基本信息',
        layout: 'form',
        fields: [
          { id: 'f-title', type: 'text', label: 'Bug标题', required: true, layout: { width: 'full', order: 0 }, placeholder: '简要描述问题' },
          { id: 'f-severity', type: 'select', label: '严重程度', required: true, layout: { width: 'half', order: 1 }, options: [{ label: '致命', value: 'fatal' }, { label: '严重', value: 'critical' }, { label: '一般', value: 'major' }, { label: '轻微', value: 'minor' }] },
          { id: 'f-priority', type: 'select', label: '优先级', required: true, layout: { width: 'half', order: 2 }, options: [{ label: '紧急', value: 'urgent' }, { label: '高', value: 'high' }, { label: '中', value: 'medium' }, { label: '低', value: 'low' }] },
          { id: 'f-module', type: 'text', label: '所属模块', required: true, layout: { width: 'half', order: 3 }, placeholder: '如：用户认证模块' },
          { id: 'f-reporter', type: 'person', label: '报告人', required: true, layout: { width: 'half', order: 4 } },
          { id: 'f-report-date', type: 'date', label: '报告日期', required: true, layout: { width: 'half', order: 5 } },
        ],
      },
      {
        id: 'sec-reproduce',
        title: '复现步骤',
        layout: 'wizard',
        fields: [
          { id: 'f-precondition', type: 'richtext', label: '前置条件', required: false, layout: { width: 'full', order: 0 } },
          { id: 'f-steps', type: 'richtext', label: '复现步骤', required: true, layout: { width: 'full', order: 1 }, placeholder: '1. 打开...\n2. 点击...\n3. 输入...' },
          { id: 'f-expected', type: 'richtext', label: '预期结果', required: true, layout: { width: 'full', order: 2 } },
          { id: 'f-actual', type: 'richtext', label: '实际结果', required: true, layout: { width: 'full', order: 3 } },
        ],
      },
      {
        id: 'sec-fix',
        title: '修复过程',
        layout: 'wizard',
        fields: [
          { id: 'f-assignee', type: 'person', label: '修复人', required: true, layout: { width: 'half', order: 0 } },
          { id: 'f-fix-date', type: 'date', label: '修复日期', required: true, layout: { width: 'half', order: 1 } },
          { id: 'f-root-cause', type: 'richtext', label: '根因分析', required: true, layout: { width: 'full', order: 2 } },
          { id: 'f-solution', type: 'richtext', label: '修复方案', required: true, layout: { width: 'full', order: 3 } },
        ],
      },
      {
        id: 'sec-verify',
        title: '验证与总结',
        layout: 'form',
        fields: [
          { id: 'f-verify-result', type: 'select', label: '验证结果', required: true, layout: { width: 'half', order: 0 }, options: [{ label: '验证通过', value: 'pass' }, { label: '验证不通过', value: 'fail' }, { label: '待验证', value: 'pending' }] },
          { id: 'f-verifier', type: 'person', label: '验证人', required: false, layout: { width: 'half', order: 1 } },
          { id: 'f-note', type: 'textarea', label: '备注', required: false, layout: { width: 'full', order: 3 } },
        ],
      },
    ],
  },
  {
    id: 'preset-service-ticket',
    name: '客服工单处理报告',
    description: '适用于客户投诉、服务请求、售后问题等工单处理记录',
    icon: '🎧',
    category: 'service',
    version: '1.0',
    sections: [
      {
        id: 'sec-basic',
        title: '工单信息',
        layout: 'form',
        fields: [
          { id: 'f-title', type: 'text', label: '工单标题', required: true, layout: { width: 'full', order: 0 }, placeholder: '简要描述问题' },
          { id: 'f-type', type: 'select', label: '工单类型', required: true, layout: { width: 'half', order: 1 }, options: [{ label: '投诉', value: 'complaint' }, { label: '咨询', value: 'inquiry' }, { label: '售后', value: 'after-sales' }, { label: '建议', value: 'suggestion' }] },
          { id: 'f-priority', type: 'select', label: '优先级', required: true, layout: { width: 'half', order: 2 }, options: [{ label: '紧急', value: 'urgent' }, { label: '高', value: 'high' }, { label: '中', value: 'medium' }, { label: '低', value: 'low' }] },
          { id: 'f-channel', type: 'select', label: '来源渠道', required: false, layout: { width: 'half', order: 3 }, options: [{ label: '电话', value: 'phone' }, { label: '邮件', value: 'email' }, { label: '在线客服', value: 'chat' }, { label: '社交媒体', value: 'social' }] },
          { id: 'f-create-time', type: 'datetime', label: '创建时间', required: true, layout: { width: 'half', order: 4 } },
        ],
      },
      {
        id: 'sec-customer',
        title: '客户信息',
        layout: 'form',
        fields: [
          { id: 'f-customer-name', type: 'text', label: '客户姓名', required: true, layout: { width: 'half', order: 0 } },
          { id: 'f-customer-contact', type: 'text', label: '联系方式', required: true, layout: { width: 'half', order: 1 } },
          { id: 'f-customer-id', type: 'text', label: '客户ID/订单号', required: false, layout: { width: 'half', order: 2 } },
        ],
      },
      {
        id: 'sec-detail',
        title: '问题详情',
        layout: 'wizard',
        fields: [
          { id: 'f-description', type: 'richtext', label: '问题描述', required: true, layout: { width: 'full', order: 0 }, placeholder: '客户反馈的详细问题' },
          { id: 'f-expectation', type: 'richtext', label: '客户期望', required: false, layout: { width: 'full', order: 1 }, placeholder: '客户希望如何解决' },
        ],
      },
      {
        id: 'sec-handling',
        title: '处理记录',
        layout: 'wizard',
        fields: [
          { id: 'f-handler', type: 'person', label: '处理人', required: true, layout: { width: 'half', order: 0 } },
          { id: 'f-handle-time', type: 'datetime', label: '处理时间', required: true, layout: { width: 'half', order: 1 } },
          { id: 'f-process', type: 'richtext', label: '处理过程', required: true, layout: { width: 'full', order: 2 } },
          { id: 'f-solution', type: 'richtext', label: '解决方案', required: true, layout: { width: 'full', order: 3 } },
        ],
      },
      {
        id: 'sec-result',
        title: '处理结果',
        layout: 'form',
        fields: [
          { id: 'f-result', type: 'select', label: '处理结果', required: true, layout: { width: 'half', order: 0 }, options: [{ label: '已解决-客户满意', value: 'resolved-satisfied' }, { label: '已解决-客户不满意', value: 'resolved-unsatisfied' }, { label: '部分解决', value: 'partial' }, { label: '未解决-需升级', value: 'escalated' }] },
          { id: 'f-satisfaction', type: 'select', label: '客户满意度', required: false, layout: { width: 'half', order: 2 }, options: [{ label: '非常满意', value: '5' }, { label: '满意', value: '4' }, { label: '一般', value: '3' }, { label: '不满意', value: '2' }] },
          { id: 'f-note', type: 'textarea', label: '备注', required: false, layout: { width: 'full', order: 3 } },
        ],
      },
    ],
  },
];
