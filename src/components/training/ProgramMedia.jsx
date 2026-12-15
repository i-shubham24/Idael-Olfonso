import Img from '../Img'
import Video from '../Video'

/* A program's film when it has one (poster = its photo), otherwise its photo. */
export default function ProgramMedia({ program, className = '', sizes = '50vw', eager = false }) {
  const style = { objectPosition: program.focus }
  if (program.video) {
    return <Video video={program.video} poster={program.image} className={`h-full w-full object-cover ${className}`} style={style} />
  }
  return <Img image={program.image} alt="" width={1280} sizes={sizes} eager={eager} className={`h-full w-full object-cover ${className}`} style={style} />
}
