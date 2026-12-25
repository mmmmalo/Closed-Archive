export const startupConfig = {
  "steps": [
    "查看示例车型系统",
    "从整车结构定位部件",
    "查看部件的作用和连接关系"
  ],
  "endpoints": [
    {
      "method": "GET",
      "path": "/api/state",
      "ready": true,
      "repeatable": true,
      "managed": true
    }
  ]
};
