import { logger } from '../../services/logger.service.js'
import { boardService } from './board.service.js'

export async function getBoards(req, res) {
	try {
		const filterBy = {
			txt: req.query.txt || '',
			sortField: req.query.sortField || '',
			sortDir: req.query.sortDir || 1,
			pageIdx: req.query.pageIdx,
		}
		const boards = await boardService.query(filterBy)
		res.json(boards)
	} catch (err) {
		logger.error('Failed to get boards', err)
		res.status(400).send({ err: 'Failed to get boards' })
	}
}

export async function getBoardById(req, res) {
	try {
		const boardId = req.params.id
		const board = await boardService.getById(boardId)
		res.json(board)
	} catch (err) {
		logger.error('Failed to get board', err)
		res.status(400).send({ err: 'Failed to get board' })
	}
}

export async function addBoard(req, res) {
	try {
		const { loggedinUser, body } = req

		if (typeof body?.title !== 'string' || !body.title.trim()) {
			return res.status(400).send({ err: 'Title is required' })
		}

		const board = {
			title: body.title.trim(),
			isStarred: body.isStarred ?? false,
			archivedAt: body.archivedAt ?? null,
			style: body.style ?? { backgroundImage: '' },
			members: body.members ?? [],
			labels: body.labels ?? [],
			groups: body.groups ?? [],
			activities: body.activities ?? [],
			createdBy: {
				_id: loggedinUser._id,
				fullname: loggedinUser.fullname,
				imgUrl: loggedinUser.imgUrl || ''
			}
		}

		const addedBoard = await boardService.add(board)
		res.json(addedBoard)

	} catch (err) {
		logger.error('Failed to add board', err)
		res.status(500).send({ err: 'Failed to add board' })
	}
}

export async function updateBoard(req, res) {
	try {
		const boardId = req.params.id
		const boardToUpdate = req.body

		const board = await boardService.getById(boardId)

		if (!board) {
			return res.status(404).send({ err: 'Board not found' })
		}

		const updatedBoard = await boardService.update(
			board,
			boardToUpdate
		)

		res.json(updatedBoard)

	} catch (err) {
		logger.error('Failed to update board', err)
		res.status(500).send({ err: 'Failed to update board' })
	}
}

export async function removeBoard(req, res) {
	try {
		const board = await boardService.getById(req.params.id)

		if (!board) {
			return res.status(404).send({ err: 'Board not found' })
		}

		const removedId = await boardService.remove(board._id)

		res.send(removedId)

	} catch (err) {
		logger.error('Failed to remove board', err)
		res.status(500).send({ err: 'Failed to remove board' })
	}
}

export async function addBoardMsg(req, res) {
	const { loggedinUser } = req

	try {
		const boardId = req.params.id
		const msg = {
			txt: req.body.txt,
			by: loggedinUser,
		}
		const savedMsg = await boardService.addBoardMsg(boardId, msg)
		res.json(savedMsg)
	} catch (err) {
		logger.error('Failed to add board msg', err)
		res.status(400).send({ err: 'Failed to add board msg' })
	}
}

export async function removeBoardMsg(req, res) {
	try {
		const { id: boardId, msgId } = req.params

		const removedId = await boardService.removeBoardMsg(boardId, msgId)
		res.send(removedId)
	} catch (err) {
		logger.error('Failed to remove board msg', err)
		res.status(400).send({ err: 'Failed to remove board msg' })
	}
}
