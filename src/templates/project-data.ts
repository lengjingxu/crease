// Synthetic records for local navigation, filters and pagination.
export type Project = {
  id: string; name: string; owner: string; status: "进行中" | "已完成" | "待启动";
  budget: number; progress: number; milestone: string; date: string;
};

export const projects: Project[] = [
  {id:"CR-001",name:"城市空间研究",owner:"林晓",status:"进行中",budget:28000,progress:72,milestone:"方案评审",date:"12月31日"},
  {id:"CR-002",name:"品牌官网改版",owner:"陈然",status:"进行中",budget:42000,progress:45,milestone:"交互走查",date:"1月8日"},
  {id:"CR-003",name:"移动产品设计",owner:"周予",status:"待启动",budget:36000,progress:0,milestone:"需求讨论",date:"1月15日"},
  {id:"CR-004",name:"设计系统升级",owner:"许知",status:"已完成",budget:18500,progress:100,milestone:"已交付",date:"12月16日"},
  {id:"CR-005",name:"内容工作台",owner:"林晓",status:"进行中",budget:24000,progress:35,milestone:"内容确认",date:"1月12日"},
  {id:"CR-006",name:"年度品牌手册",owner:"陈然",status:"已完成",budget:16000,progress:100,milestone:"已交付",date:"12月23日"},
  {id:"CR-007",name:"数据看板研究",owner:"周予",status:"待启动",budget:12000,progress:0,milestone:"项目启动",date:"1月20日"},
  {id:"CR-008",name:"城市导视设计",owner:"叶青",status:"进行中",budget:14000,progress:60,milestone:"现场校样",date:"1月10日"},
  {id:"CR-009",name:"城市影像档案",owner:"许知",status:"进行中",budget:32000,progress:28,milestone:"素材整理",date:"1月18日"},
  {id:"CR-010",name:"城市漫游地图",owner:"周予",status:"进行中",budget:20000,progress:85,milestone:"交付验收",date:"1月2日"},
  {id:"CR-011",name:"城市公共艺术",owner:"陈然",status:"进行中",budget:26000,progress:53,milestone:"中期评审",date:"1月6日"},
];
