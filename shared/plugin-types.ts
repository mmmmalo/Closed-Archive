// ---- plugin:ev_component_structure_qa_1 ----
// ============================================================
// 插件 ev_component_structure_qa_1 (新能源汽车部件结构讲解问答) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export type EvComponentStructureQaOneInput = {
  /** 当前选中部件的公开业务事实信息，包括部件ID、名称、所属系统、描述、材料、虚构教学参考参数、连接关系等 */
  component_info: string;
  /** 用户提出的关于该部件结构的问题 */
  user_question: string;
};

/**
 * const input: EvComponentStructureQaOneInput = { component_info, user_question };
 * capabilityClient.load('ev_component_structure_qa_1').callStream<EvComponentStructureQaOneOutput>('textGenerate', input)
 * 每个 chunk 就是下面这个扁平对象，字段名与 EvComponentStructureQaOneOutput 一致，外面没有 data / choices / message 包装：
 *   {"response":"示例文本","content":"示例文本"}
 * 返回值可能是 AsyncIterable<chunk>，也可能是 { output: AsyncIterable<chunk> }，取流前先归一化。
 * 逐段累加：
 *   for await (const chunk of stream) { result += chunk.response ?? ''; }
 */
export type EvComponentStructureQaOneOutput = {
  response?: string;
  content: string;
};
// ---- end:ev_component_structure_qa_1 ----