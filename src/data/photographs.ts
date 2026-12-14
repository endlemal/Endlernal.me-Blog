import college from '../assets/avalon-hero/college-street.webp'
import cosen from '../assets/avalon-hero/cosen.webp'
import wall from '../assets/avalon-hero/hadrians-wall.webp'
import gardens from '../assets/avalon-hero/princes-street.webp'

// The map points to a named place, not the photographer's exact position.
export const photographs = [
  {
    image: gardens,
    filename: 'princes-street.webp',
    city: 'Edinburgh',
    cityZh: '爱丁堡',
    place: '王子街花园',
    title: ['Princes St.', 'Gardens'],
    caption: '午后的阳光洒满爱丁堡王子街花园。\n透过树梢，刚好能看见城堡。',
    alt: '蓝天和绿树之间的爱丁堡城堡',
    map: 'Princes Street Gardens, Edinburgh, Scotland',
    position: '52% 50%',
    framing: 'landmark',
  },
  {
    image: cosen,
    filename: 'cosen.webp',
    city: 'Nanjing',
    cityZh: '南京',
    place: '可森日咖夜酒',
    title: ['Cosen', 'Café & Bar'],
    caption: '南京，可森日咖夜酒。\n吧台边留着一把空椅子，灯光像一颗小太阳。',
    alt: '可森日咖夜酒吧台的暖色球灯和一排酒瓶',
    map: '南京 可森日咖夜酒',
    position: '43% 50%',
  },
  {
    image: college,
    filename: 'college-street.webp',
    city: 'Newcastle',
    cityZh: '纽卡斯尔',
    place: '学院街',
    title: ['College', 'Street'],
    caption: '纽卡斯尔的冬天天黑得早。\n沿着学院街往前走，头顶的灯一串串亮起来。',
    alt: '蓝色夜空下，行人穿过挂满灯饰的街道',
    map: 'College Street, Newcastle upon Tyne, UK',
    position: '45% 45%',
  },
  {
    image: wall,
    filename: 'hadrians-wall.webp',
    city: 'Northumberland',
    cityZh: '诺森伯兰',
    place: '哈德良长城',
    title: ['Hadrian’s', 'Wall'],
    caption: '风吹过诺森伯兰国家公园的草坡。\n沿着哈德良长城走，石墙一直伸向远方。',
    alt: '哈德良长城旁的旅行自拍，身后是石墙和开阔草原',
    map: 'Hadrian’s Wall, Northumberland National Park, England',
    position: '18% 76%',
    framing: 'portrait',
  },
]
