import { randomInt, randomUUID } from 'node:crypto'
import { createGame, addPlayer, removePlayer, play } from './game.mjs'

export function registerTruth(io) {
  const channel = io.of('/truth')
  const rooms = new Map()
  function send(room) {
    const state = room.game
    for (const seat of room.seats)
      seat.socket?.emit('state', {
        ...state,
        used: { truth: [], dare: [] },
        code: room.code,
        me: room.seats.indexOf(seat),
      })
  }
  function leave(room, seat) {
    const index = room.seats.indexOf(seat)
    if (index < 0) return
    room.seats.splice(index, 1)
    removePlayer(room.game, index)
    if (!room.seats.length) rooms.delete(room.code)
    else send(room)
  }
  channel.on('connection', (socket) => {
    let room, seat
    socket.on('enter', (data) => {
      if (room || !data) return
      try {
        let code = data.code
        let target = rooms.get(code)
        if (!code) {
          if (rooms.size >= 1000) throw Error('Đang có quá nhiều phòng.')
          do {
            code = String(randomInt(100000, 1000000))
          } while (rooms.has(code))
          target = { code, game: createGame(data.packs), seats: [] }
        }
        if (!target) throw Error('Không tìm thấy phòng. Kiểm tra lại mã nhé.')
        const old = target.seats.find((s) => s.token === data.token)
        if (old) {
          old.socket?.disconnect(true)
          clearTimeout(old.timer)
          seat = old
        } else {
          if (target.game.round) throw Error('Ván đang chơi. Hãy đợi chủ phòng mở lại sảnh.')
          addPlayer(target.game, data.name)
          seat = { token: randomUUID() }
          target.seats.push(seat)
        }
        room = target
        rooms.set(code, room)
        seat.socket = socket
        socket.emit('ticket', seat.token)
        send(room)
      } catch (e) {
        socket.emit('notice', e.message)
      }
    })
    socket.on('play', (action, revision) => {
      if (!room || seat.socket !== socket || revision !== room.game.revision) return
      const host = room.seats[0] === seat
      const turn = room.seats[room.game.turn] === seat
      if (!host && (!turn || !room.game.round || action === 'reset')) return
      if (play(room.game, action)) send(room)
    })
    socket.on('disconnect', (reason) => {
      if (!room || seat.socket !== socket) return
      seat.socket = null
      if (reason === 'client namespace disconnect') leave(room, seat)
      else seat.timer = setTimeout(() => leave(room, seat), 30000)
    })
  })
}
