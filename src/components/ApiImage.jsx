import { useEffect, useState } from 'react'
import api from '../Services/api.js'

export default function ApiImage({ src, ...props }) {
  const [image, setImage] = useState(null)
  const path = typeof src === 'string' && src.match(/^(?:https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)?(?:\/api\/v1\.0)?(\/(?:files|uploads)\/[^?#]+)$/)?.[1]
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    let url
    api.get(path, { responseType: 'blob', signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) {
        url = URL.createObjectURL(data)
        setImage({ path, url })
      }
    }).catch(() => {
      if (!controller.signal.aborted) setImage({ path, url: 'data:,' })
    })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [path])
  const source = path ? (image?.path === path ? image.url : undefined) : src
  return <img {...props} src={source} />
}
