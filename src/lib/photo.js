/**
 * Makes a photo ready to send. A phone photo is often 10 MB, and the shop needs only a part of that.
 * The new copy also has no hidden details, such as the place where the photo was taken.
 */
export async function shrinkPhoto(file, longest = 1600) {
  const picture = await createImageBitmap(file) // fails when this is not a picture
  const scale = Math.min(1, longest / Math.max(picture.width, picture.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) })
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff' // JPG has no see-through parts
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!blob) throw new Error('No picture')
  return blob
}
