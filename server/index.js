import express from 'express';
import cors from 'cors';
import axios from 'axios';

const app = express();
app.use(cors());
app.use(express.json());

// 市场数据搜索API
app.post('/api/market-search', async (req, res) => {
  const { keywords, location } = req.body;
  
  // 构建搜索query
  const query = `${keywords.join(' ')} ${location} 招聘 薪资`;
  
  try {
    // 方案1: SerpAPI (需要key)
    const serpApiKey = process.env.SERPAPI_KEY;
    if (serpApiKey) {
      const response = await axios.get('https://serpapi.com/search', {
        params: {
          q: query,
          api_key: serpApiKey,
          engine: 'google',
          hl: 'zh-cn',
          gl: 'cn',
        },
        timeout: 10000,
      });
      
      // 解析结果
      const jobs = parseSerpResults(response.data);
      return res.json({ success: true, data: jobs });
    }
    
    // 方案2: 模拟数据（开发/demo用）
    const mockData = generateMockData(keywords, location);
    return res.json({ success: true, data: mockData, mock: true });
    
  } catch (error) {
    console.error('Market search error:', error.message);
    res.status(500).json({ success: false, error: '搜索失败' });
  }
});

// 解析SerpAPI结果
function parseSerpResults(data) {
  const results = [];
  
  // 提取organic_results中的招聘信息
  if (data.organic_results) {
    data.organic_results.forEach((result, i) => {
      if (i >= 20) return; // 限制数量
      
      const title = result.title || '';
      const snippet = result.snippet || '';
      const link = result.link || '';
      
      // 提取薪资（正则）
      const salaryMatch = snippet.match(/(\d+)[-~至](\d+)[kK千]/);
      const salary = salaryMatch ? `${salaryMatch[1]}-${salaryMatch[2]}K` : null;
      
      // 提取公司名
      const companyMatch = title.match(/^(.+?)\s*[-_|]/);
      const company = companyMatch ? companyMatch[1].trim() : null;
      
      // 提取职位名
      const jobTitle = title.replace(/招聘.*$/, '').trim();
      
      results.push({
        title: jobTitle,
        company,
        salary,
        source: link.includes('zhipin') ? 'Boss直聘' : 
                link.includes('liepin') ? '猎聘' : 
                link.includes('lagou') ? '拉勾' : '其他',
        link,
      });
    });
  }
  
  return results;
}

// 生成模拟数据（用于demo）
function generateMockData(keywords, location) {
  const companies = ['海底捞', '蜜雪冰城', '锅圈食汇', '喜茶', '奈雪的茶', '瑞幸咖啡', '星巴克', '麦当劳', '肯德基', '必胜客'];
  const salaries = ['25-35K', '30-40K', '35-45K', '40-50K', '45-60K', '50-70K'];
  const sources = ['Boss直聘', '猎聘', '拉勾', 'LinkedIn'];
  
  const results = [];
  const count = 15 + Math.floor(Math.random() * 10); // 15-25个结果
  
  for (let i = 0; i < count; i++) {
    results.push({
      title: `${location}${keywords[0] || '店长'}`,
      company: companies[Math.floor(Math.random() * companies.length)],
      salary: salaries[Math.floor(Math.random() * salaries.length)],
      source: sources[Math.floor(Math.random() * sources.length)],
      link: '#',
    });
  }
  
  return results;
}

const PORT = process.env.PORT || 3271;
app.listen(PORT, () => {
  console.log(`Market API server running on http://localhost:${PORT}`);
});
