import gamepad from '../../design/first-screen/assets/imgGamepad2.svg'
import projects from '../../design/first-screen/assets/imgGroup1.svg'
import podcast from '../../design/first-screen/assets/imgGroup.svg'
import slides from '../../design/first-screen/assets/imgPresentation.svg'
import classroom from '../assets/archive/album.png'
import portrait from '../assets/archive/portrait.png'
import books from '../assets/books.png'
import city from '../assets/city.png'

interface DiaryPage {
  title: string
  image: string
  alt: string
  caption: string
  date?: string
}

export const diary: DiaryPage[] = [
  {
    title: 'Visual Diary',
    image: city,
    alt: '暮色里的石柱和远处的城市',
    caption: '暮色落在塔尖，远处的窗户一扇接一扇亮起来',
    date: '2026-11-28T16:30',
  },
  {
    title: 'Listening To',
    image: classroom,
    alt: '斜阳穿过窗户，照亮一间空教室',
    caption: 'M01 · Yuki Kajiura',
  },
  {
    title: 'Endlernal',
    image: portrait,
    alt: '窗边的插画',
    caption: '谢谢你来到我的「阿瓦隆」',
  },
]

export const quote = '来了，爱了，送她一颗星星，走了'

// The notes are original reading prompts, not quotes from the books.
// Width and height use the unscaled spine dimensions from the design.
export const bookshelf = [
  {
    title: '简·爱',
    spine: 'JANE EYRE',
    author: '夏洛蒂·勃朗特',
    note: '离开桑菲尔德的那天清晨，简带走了什么？',
    width: 37,
    height: 138,
    paper: '#425b65',
    ink: '#f3e3c8',
  },
  {
    title: '小王子',
    author: '圣埃克苏佩里',
    note: '如果挪一把椅子就能再看一次日落。',
    width: 29,
    height: 113,
    paper: '#d8c492',
    ink: '#3b4040',
  },
  {
    title: '瓦尔登湖',
    spine: 'WALDEN',
    author: '亨利·戴维·梭罗',
    note: '清早推开木门，湖面比昨天多了一层薄冰。',
    width: 35,
    height: 131,
    paper: '#8d493b',
    ink: '#fff1d4',
  },
  {
    title: '山茶文具店',
    author: '小川糸',
    note: '写给很久没见的人，该挑什么颜色的墨水？',
    width: 32,
    height: 123,
    paper: '#d7decf',
    ink: '#394d4b',
  },
  {
    title: '夜航西飞',
    author: '柏瑞尔·马卡姆',
    note: '飞过没有灯的地方，星星就成了路标。',
    width: 35,
    height: 140,
    paper: '#434b58',
    ink: '#f1dbc3',
  },
  {
    title: '看不见的城市',
    author: '伊塔洛·卡尔维诺',
    note: '讲了那么多座城市，他在哪一句说起了故乡？',
    width: 36,
    height: 127,
    paper: '#ae7847',
    ink: '#fff1dc',
  },
  {
    title: '海边的卡夫卡',
    author: '村上春树',
    note: '在陌生的城市里，先找一间图书馆。',
    width: 32,
    height: 133,
    paper: '#bcc5c4',
    ink: '#283b48',
  },
  {
    title: '雪国',
    author: '川端康成',
    note: '车窗上，一张脸和一盏远处的灯重叠了。',
    width: 31,
    height: 109,
    paper: '#566654',
    ink: '#f5ebd9',
  },
]

type Track = {
  title: string
  artist: string
  cover: string
} & ({ audio: string, link?: never } | { link: string, audio?: never })

export const playlist: Track[] = [
  {
    title: 'M01',
    artist: 'Yuki Kajiura',
    cover: classroom,
    link: 'https://music.apple.com/cn/search?term=Yuki%20Kajiura%20M01',
  },
  {
    title: '暮色',
    artist: 'Avalon 原创',
    cover: city,
    audio: '/audio/dusk.mp3',
  },
  {
    title: '折页',
    artist: 'Avalon 原创',
    cover: books,
    audio: '/audio/fold.mp3',
  },
]

type Shortcut = {
  title: string
  icon: string
} & ({ href: string, empty?: never } | { empty: string, href?: never })

export const shortcuts: Shortcut[] = [
  { title: '游戏', icon: gamepad, href: '/avalon/branches' },
  { title: '播客', icon: podcast, empty: '还没有发布播客。' },
  { title: '幻灯片', icon: slides, empty: '还没有发布幻灯片。' },
  { title: '项目', icon: projects, href: '/projects' },
]
