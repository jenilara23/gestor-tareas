   // Dashboard Management System
class DashboardManager {
  constructor() {
    this.currentUser = null
    this.activeTab = "home"
    this.stats = {}
    this.notifications = []
    this.messages = []
    this.initializeEventListeners()
  }

  // Initialize dashboard with user data
  async initialize(user) {
    this.currentUser = user
    await this.loadUserData()
    this.updateHeader()
    this.updateHomeTab()
    this.loadNotifications()
    this.loadMessages()
    this.setupTabNavigation()
  }

  // Load user-specific data
  async loadUserData() {
    if (!this.currentUser) return

    // Load statistics based on user role
    this.stats = await window.db.getStatistics(this.currentUser.tipoUsuario, this.currentUser.matricula)

    console.log("[v0] Loaded user stats:", this.stats)
  }

  // Update header with user information
  updateHeader() {
    const userNameElement = document.getElementById("userName")
    const userRoleElement = document.getElementById("userRole")

    if (userNameElement) {
      userNameElement.textContent = `${this.currentUser.nombre} ${this.currentUser.apellidos}`
    }

    if (userRoleElement) {
      userRoleElement.textContent =
        this.currentUser.tipoUsuario.charAt(0).toUpperCase() + this.currentUser.tipoUsuario.slice(1)
      userRoleElement.className = `role-badge ${this.currentUser.tipoUsuario}`
    }
  }

  // Update home tab content
  updateHomeTab() {
    const welcomeTitle = document.getElementById("welcomeTitle")
    const welcomeDescription = document.getElementById("welcomeDescription")
    const statsGrid = document.getElementById("statsGrid")
    const roleInfo = document.getElementById("roleInfo")
    const roleDescription = document.getElementById("roleDescription")
    const registrationDate = document.getElementById("registrationDate")

    // Update welcome message
    if (welcomeTitle) {
      welcomeTitle.textContent = `Bienvenido, ${this.currentUser.nombre}`
    }

    // Update description based on role
    const descriptions = {
      administrador: "Gestiona usuarios, grupos y supervisa el sistema completo",
      maestro: "Crea proyectos, asigna tareas y evalúa el progreso de tus estudiantes",
      estudiante: "Consulta tus proyectos asignados, completa tareas y revisa tu progreso académico",
    }

    if (welcomeDescription) {
      welcomeDescription.textContent = descriptions[this.currentUser.tipoUsuario]
    }

    // Update role information
    if (roleInfo) {
      roleInfo.textContent =
        this.currentUser.tipoUsuario.charAt(0).toUpperCase() + this.currentUser.tipoUsuario.slice(1)
      roleInfo.className = `role-badge ${this.currentUser.tipoUsuario}`
    }

    if (roleDescription) {
      const roleDescriptions = {
        administrador: "Tienes acceso completo al sistema",
        maestro: "Puedes crear proyectos y evaluar estudiantes",
        estudiante: "Puedes acceder a tus proyectos y tareas",
      }
      roleDescription.textContent = roleDescriptions[this.currentUser.tipoUsuario]
    }

    if (registrationDate) {
      registrationDate.textContent = `Registrado el ${new Date(this.currentUser.fechaRegistro).toLocaleDateString()}`
    }

    // Update statistics
    this.updateStatsGrid(statsGrid)
  }

  // Update statistics grid
  updateStatsGrid(container) {
    if (!container) return

    const statsConfig = {
      administrador: [
        { label: "Usuarios Activos", value: this.stats.activeUsers || 0, icon: "users" },
        { label: "Proyectos Totales", value: this.stats.totalProjects || 0, icon: "book" },
        { label: "Tareas Totales", value: this.stats.totalTasks || 0, icon: "graduation" },
      ],
      maestro: [
        { label: "Proyectos Creados", value: this.stats.createdProjects || 0, icon: "book" },
        { label: "Tareas Asignadas", value: this.stats.assignedTasks || 0, icon: "graduation" },
        { label: "Estudiantes", value: this.stats.students || 0, icon: "users" },
      ],
      estudiante: [
        { label: "Proyectos Activos", value: this.stats.activeProjects || 0, icon: "book" },
        { label: "Tareas Pendientes", value: this.stats.pendingTasks || 0, icon: "graduation" },
        { label: "Tareas Completadas", value: this.stats.completedTasks || 0, icon: "users" },
      ],
    }

    const userStats = statsConfig[this.currentUser.tipoUsuario] || []
    container.innerHTML = ""

    userStats.forEach((stat) => {
      const statCard = document.createElement("div")
      statCard.className = "stat-card"

      const icon = this.getIconSVG(stat.icon)

      statCard.innerHTML = `
        <div class="stat-icon">${icon}</div>
        <div class="stat-info">
          <h3>${stat.value}</h3>
          <p>${stat.label}</p>
        </div>
      `

      container.appendChild(statCard)
    })

    if (this.currentUser.tipoUsuario === "estudiante") {
      this.addHoursProgressCard(container)
    }
  }

  async addHoursProgressCard(container) {
    const hoursStats = await window.db.getUserHoursStats(this.currentUser.matricula)

    const progressCard = document.createElement("div")
    progressCard.className = "hours-progress-card"

    const progressPercentage = Math.min(hoursStats.porcentajeCompletado, 100)
    const isComplete = hoursStats.horasCompletadas >= hoursStats.horasRequeridas

    progressCard.innerHTML = `
      <div class="hours-header">
        <div class="hours-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12,6 12,12 16,14"></polyline>
          </svg>
        </div>
        <div class="hours-info">
          <h3>Servicio Social</h3>
          <p>${hoursStats.horasCompletadas}/${hoursStats.horasRequeridas} horas</p>
        </div>
      </div>
      <div class="progress-bar">
        <div class="progress-fill ${isComplete ? "complete" : ""}" style="width: ${progressPercentage}%"></div>
      </div>
      <div class="hours-details">
        <span class="progress-text">${progressPercentage}% completado</span>
        ${
          isComplete
            ? '<span class="completion-badge">¡Completado!</span>'
            : `<span class="remaining-hours">${hoursStats.horasRequeridas - hoursStats.horasCompletadas} horas restantes</span>`
        }
      </div>
    `

    container.appendChild(progressCard)
  }

  // Setup tab navigation
  setupTabNavigation() {
    const tabTriggers = document.querySelectorAll(".tab-trigger")
    const tabContents = document.querySelectorAll(".tab-content")

    tabTriggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const tabName = trigger.getAttribute("data-tab")
        this.switchTab(tabName)
      })
    })
  }

  // Switch between tabs
  async switchTab(tabName) {
    // Remove active class from all tabs and contents
    document.querySelectorAll(".tab-trigger").forEach((tab) => tab.classList.remove("active"))
    document.querySelectorAll(".tab-content").forEach((content) => content.classList.remove("active"))

    // Add active class to selected tab and content
    const selectedTrigger = document.querySelector(`[data-tab="${tabName}"]`)
    const selectedContent = document.getElementById(`${tabName}Tab`)

    if (selectedTrigger) selectedTrigger.classList.add("active")
    if (selectedContent) selectedContent.classList.add("active")

    this.activeTab = tabName

    // Load tab-specific content
    switch (tabName) {
      case "main":
        await this.loadMainPanel()
        break
      case "chat":
        await this.loadChatPanel()
        break
      case "notifications":
        await this.loadNotificationsPanel()
        break
      case "profile":
        await this.loadProfilePanel()
        break
    }
  }

  // Load main panel based on user role
  async loadMainPanel() {
    const rolePanel = document.getElementById("rolePanel")
    if (!rolePanel) return

    switch (this.currentUser.tipoUsuario) {
      case "administrador":
        await this.loadAdminPanel(rolePanel)
        break
      case "maestro":
        await this.loadTeacherPanel(rolePanel)
        break
      case "estudiante":
        await this.loadStudentPanel(rolePanel)
        break
    }
  }

  // Load admin panel
  async loadAdminPanel(container) {
    const allUsers = await window.db.getAllUsers()
    const allTasks = await window.db.getAllTasks()
    const allGroups = await window.db.getAllGroups()

    container.innerHTML = `
      <div class="panel-section">
        <div class="section-header">
          <h3>Gestión de Grupos</h3>
          <p>Administra grupos de Servicio Social y Talleres/Cursos</p>
        </div>
        <div class="section-content">
          <div class="groups-actions">
            <button class="btn-primary" onclick="window.app.showCreateGroupModal()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Crear Nuevo Grupo
            </button>
            <div class="groups-filters">
              <select id="groupTypeFilter" onchange="window.dashboardManager.filterGroups()">
                <option value="all">Todos los tipos</option>
                <option value="servicio_social">Servicio Social</option>
                <option value="taller_curso">Taller/Curso</option>
              </select>
              <input type="text" id="groupSearchInput" placeholder="Buscar grupo..." onkeyup="window.dashboardManager.searchGroups()">
            </div>
          </div>
          
          <div class="groups-table-container">
            <table class="groups-table" id="groupsTable">
              <thead>
                <tr>
                  <th>Nombre del Grupo</th>
                  <th>Tipo</th>
                  <th>Maestro Responsable</th>
                  <th>Alumnos</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody id="groupsTableBody">
                ${await this.renderGroupsTable(allGroups)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div class="panel-section">
        <div class="section-header">
          <h3>Gestión de Usuarios</h3>
          <p>Administra usuarios del sistema</p>
        </div>
        <div class="section-content">
          <div class="users-actions">
            <button class="btn-primary" onclick="window.app.showCreateUserModal()">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Crear Nuevo Usuario
            </button>
            <div class="users-filters">
              <select id="userTypeFilter" onchange="window.dashboardManager.filterUsers()">
                <option value="all">Todos los tipos</option>
                <option value="administrador">Administradores</option>
                <option value="maestro">Maestros</option>
                <option value="estudiante">Estudiantes</option>
              </select>
              <select id="userStatusFilter" onchange="window.dashboardManager.filterUsers()">
                <option value="all">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>
              <input type="text" id="userSearchInput" placeholder="Buscar por nombre o matrícula..." onkeyup="window.dashboardManager.searchUsers()">
            </div>
          </div>

          <div class="users-stats">
            <div class="stat-card">
              <h4>Total Usuarios</h4>
              <div class="stat-number">${allUsers.length}</div>
            </div>
            <div class="stat-card">
              <h4>Administradores</h4>
              <div class="stat-number">${allUsers.filter(u => u.tipoUsuario === 'administrador').length}</div>
            </div>
            <div class="stat-card">
              <h4>Maestros</h4>
              <div class="stat-number">${allUsers.filter(u => u.tipoUsuario === 'maestro').length}</div>
            </div>
            <div class="stat-card">
              <h4>Estudiantes</h4>
              <div class="stat-number">${allUsers.filter(u => u.tipoUsuario === 'estudiante').length}</div>
            </div>
          </div>

          <div class="users-table-container">
            <table class="users-table" id="usersTable">
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody id="usersTableBody">
                ${await this.renderUsersTable(allUsers)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      <div class="panel-section">
        <div class="section-header">
          <h3>Tareas del Sistema</h3>
          <p>Resumen de todas las tareas</p>
        </div>
        <div class="section-content">
          <div class="tasks-stats">
            <div class="stat-card">
              <h4>Total Tareas</h4>
              <div class="stat-number">${allTasks.length}</div>
            </div>
            <div class="stat-card">
              <h4>Pendientes</h4>
              <div class="stat-number">${allTasks.filter(t => t.status === 'pending').length}</div>
            </div>
            <div class="stat-card">
              <h4>En Progreso</h4>
              <div class="stat-number">${allTasks.filter(t => t.status === 'in-progress').length}</div>
            </div>
            <div class="stat-card">
              <h4>Completadas</h4>
              <div class="stat-number">${allTasks.filter(t => t.status === 'completed').length}</div>
            </div>
          </div>
        </div>
      </div>
    `
  }

  async renderGroupsTable(groups) {
    if (!groups || groups.length === 0) {
      return '<tr><td colspan="6" class="no-data">No hay grupos creados</td></tr>'
    }

    const rows = await Promise.all(groups.map(async (group) => {
      const teacher = await window.db.getUser(group.maestroResponsable)
      const teacherName = teacher ? `${teacher.nombre} ${teacher.apellidos}` : 'Sin asignar'
      const studentCount = (group.alumnosAsignados || []).length
      const typeLabel = group.tipoGrupo === 'servicio_social' ? 'Servicio Social' : 'Taller/Curso'
      const statusClass = group.activo ? 'active' : 'inactive'
      const statusLabel = group.activo ? 'Activo' : 'Inactivo'

      return `
        <tr data-group-id="${group.id}" data-group-type="${group.tipoGrupo}">
          <td><strong>${group.nombreGrupo}</strong></td>
          <td><span class="type-badge ${group.tipoGrupo}">${typeLabel}</span></td>
          <td>${teacherName}</td>
          <td>
            <span class="student-count">${studentCount} estudiante${studentCount !== 1 ? 's' : ''}</span>
          </td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td class="actions-cell">
            <button onclick="window.dashboardManager.viewGroupStudents(${group.id})" class="btn-icon" title="Ver Alumnos">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </button>
            <button onclick="window.app.showEditGroupModal(${group.id})" class="btn-icon" title="Editar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button onclick="window.dashboardManager.toggleGroupStatus(${group.id})" class="btn-icon" title="${group.activo ? 'Desactivar' : 'Activar'}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </button>
            <button onclick="window.dashboardManager.deleteGroup(${group.id})" class="btn-icon btn-danger" title="Eliminar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3,6 5,6 21,6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </td>
        </tr>
      `
    }))

    return rows.join('')
  }

  filterGroups() {
    const filterValue = document.getElementById('groupTypeFilter').value
    const rows = document.querySelectorAll('#groupsTableBody tr')

    rows.forEach(row => {
      if (filterValue === 'all') {
        row.style.display = ''
      } else {
        const groupType = row.getAttribute('data-group-type')
        row.style.display = groupType === filterValue ? '' : 'none'
      }
    })
  }

  searchGroups() {
    const searchValue = document.getElementById('groupSearchInput').value.toLowerCase()
    const rows = document.querySelectorAll('#groupsTableBody tr')

    rows.forEach(row => {
      const groupName = row.querySelector('td:first-child')?.textContent.toLowerCase() || ''
      row.style.display = groupName.includes(searchValue) ? '' : 'none'
    })
  }

  async viewGroupStudents(groupId) {
    const group = await window.db.getGroupById(groupId)
    if (!group) {
      alert('Grupo no encontrado')
      return
    }

    const teacher = await window.db.getUser(group.maestroResponsable)
    const teacherName = teacher ? `${teacher.nombre} ${teacher.apellidos}` : 'Sin asignar'
    
    // Get all students in the group
    const students = await Promise.all(
      (group.alumnosAsignados || []).map(async (studentId) => {
        const student = await window.db.getUser(studentId)
        return student
      })
    )
    const validStudents = students.filter(s => s !== undefined)

    // Get all available students (not in this group)
    const allUsers = await window.db.getAllUsers()
    const availableStudents = allUsers.filter(u => 
      u.tipoUsuario === 'estudiante' && 
      !group.alumnosAsignados.includes(u.matricula)
    )

    const modal = document.createElement('div')
    modal.className = 'modal-overlay active'
    modal.id = 'groupStudentsModal'

    modal.innerHTML = `
      <div class="modal-content large-modal">
        <div class="modal-header">
          <div>
            <h2>${group.nombreGrupo}</h2>
            <p class="modal-subtitle">
              <span class="type-badge ${group.tipoGrupo}">
                ${group.tipoGrupo === 'servicio_social' ? 'Servicio Social' : 'Taller/Curso'}
              </span>
              <span class="teacher-info">Maestro: ${teacherName}</span>
            </p>
          </div>
          <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
        </div>
        
        <div class="modal-body">
          <div class="students-section">
            <div class="section-header">
              <h3>Alumnos Inscritos (${validStudents.length})</h3>
              <button class="btn-primary btn-small" onclick="window.dashboardManager.showAddStudentsModal(${groupId})">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Agregar Alumnos
              </button>
            </div>
            
            <div class="students-list">
              ${validStudents.length > 0 ? validStudents.map(student => `
                <div class="student-card">
                  <div class="student-avatar">${student.nombre.charAt(0)}${student.apellidos.charAt(0)}</div>
                  <div class="student-info">
                    <h4>${student.nombre} ${student.apellidos}</h4>
                    <p>${student.email}</p>
                    <span class="student-id">Matrícula: ${student.matricula}</span>
                  </div>
                  <button onclick="window.dashboardManager.removeStudentFromGroup(${groupId}, '${student.matricula}')" class="btn-icon btn-danger" title="Remover del grupo">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </div>
              `).join('') : '<p class="no-data">No hay alumnos inscritos en este grupo</p>'}
            </div>
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn-outline" onclick="this.closest('.modal-overlay').remove()">Cerrar</button>
        </div>
      </div>
    `

    document.body.appendChild(modal)
  }

  async showAddStudentsModal(groupId) {
    const group = await window.db.getGroupById(groupId)
    const allUsers = await window.db.getAllUsers()
    const availableStudents = allUsers.filter(u => 
      u.tipoUsuario === 'estudiante' && 
      u.activo &&
      !(group.alumnosAsignados || []).includes(u.matricula)
    )

    const modal = document.createElement('div')
    modal.className = 'modal-overlay active'
    modal.id = 'addStudentsModal'

    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h2>Agregar Alumnos a ${group.nombreGrupo}</h2>
          <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
        </div>
        
        <div class="modal-body">
          <div class="search-box">
            <input type="text" id="studentSearchInput" placeholder="Buscar alumno..." onkeyup="window.dashboardManager.filterAvailableStudents()">
          </div>
          
          <div class="available-students-list" id="availableStudentsList">
            ${availableStudents.length > 0 ? availableStudents.map(student => `
              <div class="student-card selectable" data-student-name="${student.nombre} ${student.apellidos}">
                <div class="student-avatar">${student.nombre.charAt(0)}${student.apellidos.charAt(0)}</div>
                <div class="student-info">
                  <h4>${student.nombre} ${student.apellidos}</h4>
                  <p>${student.email}</p>
                  <span class="student-id">Matrícula: ${student.matricula}</span>
                </div>
                <button onclick="window.dashboardManager.addStudentToGroup(${groupId}, '${student.matricula}')" class="btn-primary btn-small">
                  Agregar
                </button>
              </div>
            `).join('') : '<p class="no-data">No hay alumnos disponibles para agregar</p>'}
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn-outline" onclick="this.closest('.modal-overlay').remove()">Cerrar</button>
        </div>
      </div>
    `

    document.body.appendChild(modal)
  }

  filterAvailableStudents() {
    const searchValue = document.getElementById('studentSearchInput').value.toLowerCase()
    const studentCards = document.querySelectorAll('#availableStudentsList .student-card')

    studentCards.forEach(card => {
      const studentName = card.getAttribute('data-student-name').toLowerCase()
      card.style.display = studentName.includes(searchValue) ? '' : 'none'
    })
  }

  async addStudentToGroup(groupId, studentId) {
    try {
      const currentUser = window.auth.getCurrentUser()
      await window.db.assignUserToGroup(groupId, studentId, currentUser.matricula)
      
      alert('Alumno agregado exitosamente al grupo')
      
      // Close add students modal and refresh group students view
      document.getElementById('addStudentsModal')?.remove()
      document.getElementById('groupStudentsModal')?.remove()
      
      // Refresh the view
      await this.viewGroupStudents(groupId)
    } catch (error) {
      console.error('[v0] Error adding student to group:', error)
      alert(error.message || 'Error al agregar alumno al grupo')
    }
  }

  async removeStudentFromGroup(groupId, studentId) {
    if (!confirm('¿Estás seguro de que deseas remover este alumno del grupo?')) {
      return
    }

    try {
      await window.db.removeUserFromGroup(groupId, studentId)
      alert('Alumno removido exitosamente del grupo')
      
      // Refresh the view
      document.getElementById('groupStudentsModal')?.remove()
      await this.viewGroupStudents(groupId)
    } catch (error) {
      console.error('[v0] Error removing student from group:', error)
      alert('Error al remover alumno del grupo')
    }
  }

  async toggleGroupStatus(groupId) {
    try {
      const group = await window.db.getGroupById(groupId)
      if (!group) {
        alert('Grupo no encontrado')
        return
      }

      const newStatus = !group.activo
      const action = newStatus ? 'activar' : 'desactivar'
      
      if (!confirm(`¿Estás seguro de que deseas ${action} este grupo?`)) {
        return
      }

      await window.db.updateGroup(groupId, { ...group, activo: newStatus })
      alert(`Grupo ${newStatus ? 'activado' : 'desactivado'} exitosamente`)
      
      // Refresh the panel
      await this.loadMainPanel()
    } catch (error) {
      console.error('[v0] Error toggling group status:', error)
      alert('Error al cambiar el estado del grupo')
    }
  }

  async deleteGroup(groupId) {
    try {
      const group = await window.db.getGroupById(groupId)
      if (!group) {
        alert('Grupo no encontrado')
        return
      }

      const studentCount = (group.alumnosAsignados || []).length
      const confirmMessage = studentCount > 0 
        ? `Este grupo tiene ${studentCount} alumno(s) inscrito(s). ¿Estás seguro de que deseas eliminarlo?`
        : '¿Estás seguro de que deseas eliminar este grupo?'

      if (!confirm(confirmMessage)) {
        return
      }

      await window.db.deleteGroup(groupId)
      alert('Grupo eliminado exitosamente')
      
      // Refresh the panel
      await this.loadMainPanel()
    } catch (error) {
      console.error('[v0] Error deleting group:', error)
      alert('Error al eliminar el grupo')
    }
  }

  // User Management Methods
  async renderUsersTable(users) {
    if (!users || users.length === 0) {
      return '<tr><td colspan="7" class="no-data">No hay usuarios registrados</td></tr>'
    }

    const rows = users.map(user => {
      const statusClass = user.activo ? 'active' : 'inactive'
      const statusLabel = user.activo ? 'Activo' : 'Inactivo'
      const typeLabel = user.tipoUsuario.charAt(0).toUpperCase() + user.tipoUsuario.slice(1)
      const registrationDate = new Date(user.fechaRegistro).toLocaleDateString()

      return `
        <tr data-user-id="${user.matricula}" data-user-type="${user.tipoUsuario}" data-user-status="${user.activo ? 'active' : 'inactive'}">
          <td><strong>${user.matricula}</strong></td>
          <td>${user.nombre} ${user.apellidos}</td>
          <td>${user.email}</td>
          <td><span class="type-badge ${user.tipoUsuario}">${typeLabel}</span></td>
          <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
          <td>${registrationDate}</td>
          <td class="actions-cell">
            <button onclick="window.dashboardManager.viewUserDetails('${user.matricula}')" class="btn-icon" title="Ver Detalles">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </button>
            <button onclick="window.app.showEditUserModal('${user.matricula}')" class="btn-icon" title="Editar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button onclick="window.dashboardManager.toggleUserStatus('${user.matricula}')" class="btn-icon" title="${user.activo ? 'Desactivar' : 'Activar'}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </button>
            <button onclick="window.dashboardManager.deleteUser('${user.matricula}')" class="btn-icon btn-danger" title="Eliminar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3,6 5,6 21,6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </td>
        </tr>
      `
    })

    return rows.join('')
  }

  filterUsers() {
    const typeFilter = document.getElementById('userTypeFilter').value
    const statusFilter = document.getElementById('userStatusFilter').value
    const rows = document.querySelectorAll('#usersTableBody tr')

    rows.forEach(row => {
      const userType = row.getAttribute('data-user-type')
      const userStatus = row.getAttribute('data-user-status')
      
      let showRow = true
      
      if (typeFilter !== 'all' && userType !== typeFilter) {
        showRow = false
      }
      
      if (statusFilter !== 'all' && userStatus !== statusFilter) {
        showRow = false
      }
      
      row.style.display = showRow ? '' : 'none'
    })
  }

  searchUsers() {
    const searchValue = document.getElementById('userSearchInput').value.toLowerCase()
    const rows = document.querySelectorAll('#usersTableBody tr')

    rows.forEach(row => {
      const matricula = row.getAttribute('data-user-id')?.toLowerCase() || ''
      const userName = row.querySelector('td:nth-child(2)')?.textContent.toLowerCase() || ''
      const matchesSearch = matricula.includes(searchValue) || userName.includes(searchValue)
      
      row.style.display = matchesSearch ? '' : 'none'
    })
  }

  async viewUserDetails(matricula) {
    try {
      const user = await window.db.getUser(matricula)
      if (!user) {
        alert('Usuario no encontrado')
        return
      }

      const userGroups = await window.db.getUserGroups(matricula)
      const userTasks = await window.db.getTasksByUser(matricula)
      const hoursStats = user.tipoUsuario === 'estudiante' ? await window.db.getUserHoursStats(matricula) : null

      const modal = document.createElement('div')
      modal.className = 'modal-overlay active'
      modal.id = 'userDetailsModal'

      modal.innerHTML = `
        <div class="modal-content large-modal">
          <div class="modal-header">
            <div>
              <h2>${user.nombre} ${user.apellidos}</h2>
              <p class="modal-subtitle">
                <span class="type-badge ${user.tipoUsuario}">
                  ${user.tipoUsuario.charAt(0).toUpperCase() + user.tipoUsuario.slice(1)}
                </span>
                <span class="status-badge ${user.activo ? 'active' : 'inactive'}">
                  ${user.activo ? 'Activo' : 'Inactivo'}
                </span>
              </p>
            </div>
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
          </div>
          
          <div class="modal-body">
            <div class="user-details-grid">
              <div class="detail-section">
                <h3>Información Personal</h3>
                <div class="detail-item">
                  <label>Matrícula:</label>
                  <span>${user.matricula}</span>
                </div>
                <div class="detail-item">
                  <label>Email:</label>
                  <span>${user.email}</span>
                </div>
                <div class="detail-item">
                  <label>Fecha de Registro:</label>
                  <span>${new Date(user.fechaRegistro).toLocaleDateString()}</span>
                </div>
              </div>

              ${user.tipoUsuario === 'estudiante' && hoursStats ? `
                <div class="detail-section">
                  <h3>Servicio Social</h3>
                  <div class="detail-item">
                    <label>Horas Completadas:</label>
                    <span>${hoursStats.horasCompletadas} / ${hoursStats.horasRequeridas}</span>
                  </div>
                  <div class="detail-item">
                    <label>Progreso:</label>
                    <span>${hoursStats.porcentajeCompletado}%</span>
                  </div>
                  <div class="detail-item">
                    <label>Tareas con Horas:</label>
                    <span>${hoursStats.tareasConHoras}</span>
                  </div>
                </div>
              ` : ''}

              <div class="detail-section">
                <h3>Actividad</h3>
                <div class="detail-item">
                  <label>Tareas Asignadas:</label>
                  <span>${userTasks.length}</span>
                </div>
                <div class="detail-item">
                  <label>Grupos:</label>
                  <span>${userGroups.length}</span>
                </div>
              </div>
            </div>

            ${userGroups.length > 0 ? `
              <div class="detail-section">
                <h3>Grupos Inscritos</h3>
                <div class="groups-list-simple">
                  ${userGroups.map(group => `
                    <div class="group-item-simple">
                      <span class="type-badge ${group.tipoGrupo}">
                        ${group.tipoGrupo === 'servicio_social' ? 'Servicio Social' : 'Taller/Curso'}
                      </span>
                      <span>${group.nombreGrupo}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
          
          <div class="modal-footer">
            <button class="btn-outline" onclick="this.closest('.modal-overlay').remove()">Cerrar</button>
            <button class="btn-primary" onclick="window.app.showEditUserModal('${user.matricula}'); document.getElementById('userDetailsModal').remove();">
              Editar Usuario
            </button>
          </div>
        </div>
      `

      document.body.appendChild(modal)
    } catch (error) {
      console.error('[v0] Error viewing user details:', error)
      alert('Error al cargar los detalles del usuario')
    }
  }

  async toggleUserStatus(matricula) {
    try {
      const user = await window.db.getUser(matricula)
      if (!user) {
        alert('Usuario no encontrado')
        return
      }

      const newStatus = !user.activo
      const action = newStatus ? 'activar' : 'desactivar'
      
      if (!confirm(`¿Estás seguro de que deseas ${action} a ${user.nombre} ${user.apellidos}?`)) {
        return
      }

      await window.db.updateUser(matricula, { ...user, activo: newStatus })
      
      if (window.app) {
        window.app.showAlert(`Usuario ${newStatus ? 'activado' : 'desactivado'} exitosamente`, 'success')
      }
      
      // Refresh the panel
      await this.loadMainPanel()
    } catch (error) {
      console.error('[v0] Error toggling user status:', error)
      if (window.app) {
        window.app.showAlert('Error al cambiar el estado del usuario', 'error')
      }
    }
  }

  async deleteUser(matricula) {
    try {
      const user = await window.db.getUser(matricula)
      if (!user) {
        alert('Usuario no encontrado')
        return
      }

      const confirmMessage = `¿Estás seguro de que deseas eliminar a ${user.nombre} ${user.apellidos}?\n\nEsta acción eliminará:\n- Todas sus tareas\n- Sus asignaciones a grupos\n- Sus notificaciones\n\nEsta acción no se puede deshacer.`

      if (!confirm(confirmMessage)) {
        return
      }

      const result = await window.db.deleteUser(matricula)
      
      if (result.success) {
        if (window.app) {
          window.app.showAlert('Usuario eliminado exitosamente', 'success')
        }
        // Refresh the panel
        await this.loadMainPanel()
      }
    } catch (error) {
      console.error('[v0] Error deleting user:', error)
      if (window.app) {
        window.app.showAlert(error.message || 'Error al eliminar el usuario', 'error')
      }
    }
  }

  // Load teacher panel
  async loadTeacherPanel(container) {
    const teacherTasks = await window.db.getTasksByUser(this.currentUser.matricula)
    const teacherGroups = await window.db.getGroupsByTeacher(this.currentUser.matricula)

    container.innerHTML = `
      <div class="panel-section">
        <div class="section-header">
          <h3>Mis Grupos Asignados</h3>
          <p>Administra tus grupos y crea tareas para ellos</p>
        </div>
        <div class="section-content">
          <div class="groups-grid">
            ${
              teacherGroups.length > 0
                ? teacherGroups
                    .map(
                      (group) => `
              <div class="group-card clickable" onclick="window.dashboardManager.viewTeacherGroupDetails(${group.id})">
                <div class="group-card-header">
                  <h4>${group.nombreGrupo}</h4>
                  <span class="group-type-badge ${group.tipoGrupo}">
                    ${group.tipoGrupo === "servicio_social" ? "Servicio Social" : "Taller/Curso"}
                  </span>
                </div>
                <p class="group-description">${group.descripcion || "Sin descripción"}</p>
                <div class="group-stats">
                  <div class="stat-item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                    <span>${(group.alumnosAsignados || []).length} estudiantes</span>
                  </div>
                  <div class="stat-item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14,2 14,8 20,8"></polyline>
                    </svg>
                    <span id="group-${group.id}-tasks">Cargando...</span>
                  </div>
                </div>
                <div class="group-actions">
                  <button onclick="event.stopPropagation(); window.dashboardManager.showCreateTaskForGroup(${group.id})" class="btn-primary btn-small">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    Crear Tarea
                  </button>
                  <button onclick="event.stopPropagation(); window.dashboardManager.viewTeacherGroupDetails(${group.id})" class="btn-outline btn-small">
                    Ver Detalles
                  </button>
                </div>
              </div>
            `,
                    )
                    .join("")
                : '<p class="no-groups">No tienes grupos asignados</p>'
            }
          </div>
        </div>
      </div>
      
      <div class="panel-section">
        <div class="section-header">
          <h3>Mis Tareas Creadas</h3>
          <p>Gestiona y monitorea el progreso de las tareas asignadas</p>
        </div>
        <div class="section-content">
          <button class="btn-primary" onclick="window.app.showCreateTaskModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Crear Nueva Tarea
          </button>
          <div class="tasks-list teacher-tasks-list">
            ${
              teacherTasks.length > 0
                ? teacherTasks
                    .map(
                      (task) => `
              <div class="task-item teacher-task-item">
                <div class="task-header">
                  <h4>${task.title}</h4>
                  <div class="task-badges">
                    ${
                      task.hasHours
                        ? `<span class="hours-badge">${task.hoursAssigned} horas</span>`
                        : '<span class="no-hours-badge">Sin horas</span>'
                    }
                    ${task.groupId ? '<span class="group-badge">Tarea de Grupo</span>' : '<span class="individual-badge">Individual</span>'}
                    ${task.allowAttachments ? '<span class="attachments-badge">Permite archivos</span>' : ""}
                  </div>
                </div>
                <p class="task-description">${task.description}</p>
                <div class="task-meta">
                  <span class="status-badge ${task.status}">${task.status}</span>
                  <span class="priority-badge ${task.priority}">${task.priority}</span>
                  <p class="due-date">Vence: ${new Date(task.dueDate).toLocaleDateString()}</p>
                </div>
                <div class="task-actions">
                  <button onclick="window.dashboardManager.viewTaskSubmissions(${task.id})" class="btn-view">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                    Ver Entregas
                  </button>
                  <button onclick="window.app.showEditTaskModal(${task.id})" class="btn-edit">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    Editar
                  </button>
                  <button onclick="window.app.deleteTask(${task.id})" class="btn-delete">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <polyline points="3,6 5,6 21,6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 0 2-2h4a2 2 0 0 0 2 2v2"></path>
                    </svg>
                    Eliminar
                  </button>
                </div>
              </div>
            `,
                    )
                    .join("")
                : '<p class="no-tasks">No has creado tareas aún</p>'
            }
          </div>
        </div>
      </div>
    `

    // Load task counts for each group
    for (const group of teacherGroups) {
      this.loadGroupTaskCount(group.id)
    }
  }

  async loadGroupTaskCount(groupId) {
    try {
      const tasks = await window.db.getTasksByGroup(groupId)
      const countElement = document.getElementById(`group-${groupId}-tasks`)
      if (countElement) {
        countElement.textContent = `${tasks.length} tarea${tasks.length !== 1 ? 's' : ''}`
      }
    } catch (error) {
      console.error('[v0] Error loading group task count:', error)
    }
  }

  async viewTeacherGroupDetails(groupId) {
    try {
      const group = await window.db.getGroupById(groupId)
      if (!group) {
        alert('Grupo no encontrado')
        return
      }

      // Get all students in the group
      const students = await Promise.all(
        (group.alumnosAsignados || []).map(async (studentId) => {
          const student = await window.db.getUser(studentId)
          return student
        })
      )
      const validStudents = students.filter(s => s !== undefined)

      // Get all tasks for this group
      const groupTasks = await window.db.getTasksByGroup(groupId)

      const modal = document.createElement('div')
      modal.className = 'modal-overlay active'
      modal.id = 'teacherGroupDetailsModal'

      modal.innerHTML = `
        <div class="modal-content large-modal">
          <div class="modal-header">
            <div>
              <h2>${group.nombreGrupo}</h2>
              <p class="modal-subtitle">
                <span class="type-badge ${group.tipoGrupo}">
                  ${group.tipoGrupo === 'servicio_social' ? 'Servicio Social' : 'Taller/Curso'}
                </span>
                <span class="status-badge ${group.activo ? 'active' : 'inactive'}">
                  ${group.activo ? 'Activo' : 'Inactivo'}
                </span>
              </p>
            </div>
            <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">×</button>
          </div>
          
          <div class="modal-body">
            ${group.descripcion ? `
              <div class="group-description-section">
                <h3>Descripción</h3>
                <p>${group.descripcion}</p>
              </div>
            ` : ''}

            <div class="group-details-grid">
              <div class="detail-section">
                <div class="section-header-inline">
                  <h3>Estudiantes Inscritos (${validStudents.length})</h3>
                </div>
                
                <div class="students-list compact">
                  ${validStudents.length > 0 ? validStudents.map(student => `
                    <div class="student-card compact">
                      <div class="student-avatar small">${student.nombre.charAt(0)}${student.apellidos.charAt(0)}</div>
                      <div class="student-info">
                        <h4>${student.nombre} ${student.apellidos}</h4>
                        <p>${student.email}</p>
                        <span class="student-id">Matrícula: ${student.matricula}</span>
                      </div>
                    </div>
                  `).join('') : '<p class="no-data">No hay estudiantes inscritos en este grupo</p>'}
                </div>
              </div>

              <div class="detail-section">
                <div class="section-header-inline">
                  <h3>Tareas del Grupo (${groupTasks.length})</h3>
                  <button onclick="window.dashboardManager.showCreateTaskForGroup(${groupId}); document.getElementById('teacherGroupDetailsModal').remove();" class="btn-primary btn-small">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    Nueva Tarea
                  </button>
                </div>
                
                <div class="tasks-list compact">
                  ${groupTasks.length > 0 ? groupTasks.map(task => `
                    <div class="task-card compact">
                      <div class="task-card-header">
                        <h4>${task.title}</h4>
                        <div class="task-badges-inline">
                          <span class="status-badge ${task.status}">${task.status}</span>
                          ${task.hasHours ? `<span class="hours-badge small">${task.hoursAssigned}h</span>` : ''}
                        </div>
                      </div>
                      <p class="task-description-short">${task.description || 'Sin descripción'}</p>
                      <div class="task-meta-inline">
                        <span class="priority-badge ${task.priority}">${task.priority}</span>
                        <span class="due-date-short">Vence: ${new Date(task.dueDate).toLocaleDateString()}</span>
                      </div>
                      <div class="task-actions-inline">
                        <button onclick="window.dashboardManager.viewTaskSubmissions(${task.id})" class="btn-icon" title="Ver entregas">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                        </button>
                        <button onclick="window.app.showEditTaskModal(${task.id})" class="btn-icon" title="Editar">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                          </svg>
                        </button>
                        <button onclick="window.app.deleteTask(${task.id})" class="btn-icon btn-danger" title="Eliminar">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3,6 5,6 21,6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                        </button>
                      </div>
                    </div>
                  `).join('') : '<p class="no-data">No hay tareas asignadas a este grupo</p>'}
                </div>
              </div>
            </div>
          </div>
          
          <div class="modal-footer">
            <button class="btn-outline" onclick="this.closest('.modal-overlay').remove()">Cerrar</button>
            <button class="btn-primary" onclick="window.dashboardManager.showCreateTaskForGroup(${groupId}); document.getElementById('teacherGroupDetailsModal').remove();">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Crear Tarea para este Grupo
            </button>
          </div>
        </div>
      `

      document.body.appendChild(modal)
    } catch (error) {
      console.error('[v0] Error viewing teacher group details:', error)
      alert('Error al cargar los detalles del grupo')
    }
  }

  showCreateTaskForGroup(groupId) {
    // Call the app's create task modal with the group pre-selected
    if (window.app) {
      window.app.showCreateTaskModal(groupId)
    }
  }
  async viewTaskSubmissions(taskId) {
    const stats = await window.db.getTaskSubmissionStats(taskId)

    if (!stats.task) {
      alert("No se pudo cargar la información de la tarea")
      return
    }

    // Create modal for submissions view
    const modal = document.createElement("div")
    modal.className = "modal active"
    modal.id = "submissionsModal"

    modal.innerHTML = `
      <div class="modal-content large-modal">
        <div class="modal-header">
          <h2>Entregas de Tarea: ${stats.task.title}</h2>
          <button class="modal-close" onclick="this.closest('.modal').remove()">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        
        <div class="modal-body">
          <div class="submissions-stats">
            <div class="stat-card">
              <div class="stat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                </svg>
              </div>
              <div class="stat-info">
                <h3>${stats.totalStudents}</h3>
                <p>Total Estudiantes</p>
              </div>
            </div>
            
            <div class="stat-card success">
              <div class="stat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20,6 9,17 4,12"></polyline>
                </svg>
              </div>
              <div class="stat-info">
                <h3>${stats.submittedCount}</h3>
                <p>Han Entregado</p>
              </div>
            </div>
            
            <div class="stat-card warning">
              <div class="stat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12,6 12,12 16,14"></polyline>
                </svg>
              </div>
              <div class="stat-info">
                <h3>${stats.pendingCount}</h3>
                <p>Pendientes</p>
              </div>
            </div>
            
            <div class="stat-card info">
              <div class="stat-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M12 6v6l4 2"></path>
                </svg>
              </div>
              <div class="stat-info">
                <h3>${stats.submissionPercentage}%</h3>
                <p>Completado</p>
              </div>
            </div>
          </div>
          
          <div class="progress-bar-container">
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${stats.submissionPercentage}%"></div>
            </div>
            <p class="progress-text">${stats.submittedCount} de ${stats.totalStudents} estudiantes han entregado</p>
          </div>
          
          <div class="submissions-list">
            <h3>Detalle de Entregas</h3>
            ${
              stats.submissions.length > 0
                ? stats.submissions
                    .map(
                      (submission) => `
              <div class="submission-item ${submission.hasSubmitted ? "submitted" : "pending"}">
                <div class="submission-header">
                  <div class="student-info">
                    <div class="student-avatar">
                      ${submission.studentName.charAt(0).toUpperCase()}
                    </div>
                    <div class="student-details">
                      <h4>${submission.studentName}</h4>
                      <p>${submission.studentEmail}</p>
                      <span class="student-id">${submission.studentId}</span>
                    </div>
                  </div>
                  <div class="submission-status">
                    ${
                      submission.hasSubmitted
                        ? `
                      <span class="status-badge completed">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="20,6 9,17 4,12"></polyline>
                        </svg>
                        Entregado
                      </span>
                      <p class="submission-date">
                        ${new Date(submission.submissionDate).toLocaleString()}
                      </p>
                    `
                        : `
                      <span class="status-badge pending">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <circle cx="12" cy="12" r="10"></circle>
                          <polyline points="12,6 12,12 16,14"></polyline>
                        </svg>
                        Pendiente
                      </span>
                    `
                    }
                  </div>
                </div>
                
                ${
                  submission.hasSubmitted && submission.attachments.length > 0
                    ? `
                  <div class="submission-attachments">
                    <h5>Archivos Adjuntos (${submission.attachments.length})</h5>
                    <div class="attachments-grid">
                      ${submission.attachments
                        .map(
                          (att) => `
                        <div class="attachment-card">
                          <div class="attachment-icon">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                              <polyline points="7,10 12,15 17,10"></polyline>
                              <line x1="12" y1="15" x2="12" y2="3"></line>
                            </svg>
                          </div>
                          <div class="attachment-info">
                            <p class="attachment-name">${att.name}</p>
                            <p class="attachment-size">${(att.size / 1024).toFixed(2)} KB</p>
                          </div>
                          <button onclick="window.app.downloadAttachment('${att.data}', '${att.name}')" class="btn-download">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                              <polyline points="7,10 12,15 17,10"></polyline>
                              <line x1="12" y1="15" x2="12" y2="3"></line>
                            </svg>
                          </button>
                        </div>
                      `,
                        )
                        .join("")}
                    </div>
                  </div>
                `
                    : ""
                }
              </div>
            `,
                    )
                    .join("")
                : '<p class="no-submissions">No hay estudiantes asignados a esta tarea</p>'
            }
          </div>
        </div>
        
        <div class="modal-footer">
          <button class="btn-outline" onclick="this.closest('.modal').remove()">Cerrar</button>
          <button class="btn-primary" onclick="window.dashboardManager.exportSubmissions(${taskId})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7,10 12,15 17,10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Exportar Reporte
          </button>
        </div>
      </div>
    `

    document.body.appendChild(modal)
  }

  async exportSubmissions(taskId) {
    const stats = await window.db.getTaskSubmissionStats(taskId)

    const report = {
      tarea: stats.task.title,
      descripcion: stats.task.description,
      fechaVencimiento: stats.task.dueDate,
      estadisticas: {
        totalEstudiantes: stats.totalStudents,
        entregados: stats.submittedCount,
        pendientes: stats.pendingCount,
        porcentajeCompletado: stats.submissionPercentage,
      },
      entregas: stats.submissions.map((s) => ({
        estudiante: s.studentName,
        matricula: s.studentId,
        email: s.studentEmail,
        estado: s.hasSubmitted ? "Entregado" : "Pendiente",
        fechaEntrega: s.submissionDate,
        archivosAdjuntos: s.attachments.length,
      })),
    }

    const dataStr = JSON.stringify(report, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `reporte_${stats.task.title.replace(/\s+/g, "_")}_${Date.now()}.json`
    link.click()
    URL.revokeObjectURL(url)

    alert("Reporte exportado exitosamente")
  }

  // Load student panel
  async loadStudentPanel(container) {
    const studentTasks = await window.db.getAllTasksForStudent(this.currentUser.matricula)
    const hoursStats = await window.db.getUserHoursStats(this.currentUser.matricula)

    container.innerHTML = `
      <div class="panel-section">
        <div class="section-header">
          <h3>Progreso de Servicio Social</h3>
        </div>
        <div class="section-content">
          <div class="hours-summary">
            <div class="hours-card">
              <h4>Horas Completadas</h4>
              <div class="hours-number">${hoursStats.horasCompletadas}</div>
              <p>de ${hoursStats.horasRequeridas} requeridas</p>
            </div>
            <div class="hours-card">
              <h4>Progreso</h4>
              <div class="hours-number">${hoursStats.porcentajeCompletado}%</div>
              <p>del total requerido</p>
            </div>
            <div class="hours-card">
              <h4>Tareas con Horas</h4>
              <div class="hours-number">${hoursStats.tareasConHoras}</div>
              <p>tareas completadas</p>
            </div>
          </div>
        </div>
      </div>
      
      <div class="panel-section">
        <div class="section-header">
          <h3>Mis Tareas Asignadas</h3>
        </div>
        <div class="section-content">
          <div class="tasks-list">
            ${
              studentTasks.length > 0
                ? studentTasks
                    .map(
                      (task) => `
              <div class="task-item ${task.hasHours ? "has-hours" : ""}">
                <div class="task-header">
                  <h4>${task.title}</h4>
                  <div class="task-badges">
                    ${
                      task.hasHours
                        ? `<span class="hours-badge">${task.hoursAssigned} horas</span>`
                        : '<span class="no-hours-badge">Sin horas</span>'
                    }
                    ${task.groupId ? '<span class="group-badge">Tarea de Grupo</span>' : ""}
                  </div>
                </div>
                <p>${task.description}</p>
                <div class="task-meta">
                  <span class="status-badge ${task.status}">${task.status}</span>
                  <span class="priority-badge ${task.priority}">${task.priority}</span>
                  <p class="due-date">Vence: ${new Date(task.dueDate).toLocaleDateString()}</p>
                  ${
                    task.attachments && task.attachments.length > 0
                      ? `
                    <span class="attachments-count">${task.attachments.length} archivo(s)</span>
                  `
                      : ""
                  }
                </div>
                <div class="task-actions">
                  <button onclick="window.app.showTaskDetailsModal(${task.id})" class="btn-view">Ver Detalles</button>
                  ${
                    task.status !== "completed"
                      ? `<button onclick="window.dashboardManager.markTaskComplete(${task.id})" class="btn-complete">
                      Marcar Completada
                    </button>`
                      : `<span class="completed-badge">✓ Completada</span>
                    ${task.hasHours ? `<span class="hours-earned">+${task.hoursAssigned} horas acreditadas</span>` : ""}`
                  }
                </div>
              </div>
            `,
                    )
                    .join("")
                : '<p class="no-tasks">No tienes tareas asignadas</p>'
            }
          </div>
        </div>
      </div>
    `
  }

  // Load notifications
  async loadNotifications() {
    this.notifications = await window.db.getNotificationsByUser(this.currentUser.matricula)
  }

  // Load notifications panel
  async loadNotificationsPanel() {
    const notificationsList = document.getElementById("notificationsList")
    if (!notificationsList) return

    await this.loadNotifications()

    notificationsList.innerHTML = this.notifications.map((notification) => ``).join("")
  }

  // Load messages
  async loadMessages() {
    this.messages = await window.db.getAllMessages()
  }

  // Load chat panel
  async loadChatPanel() {
    const chatMessages = document.getElementById("chatMessages")
    if (!chatMessages) return

    await this.loadMessages()

    chatMessages.innerHTML = this.messages.map((message) => ``).join("")

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight
  }

  // Load profile panel
  async loadProfilePanel() {
    const profileInfo = document.getElementById("profileInfo")
    if (!profileInfo) return

    const hoursStats = await window.db.getUserHoursStats(this.currentUser.matricula)

    profileInfo.innerHTML = `
      <div class="profile-field">
        <label>Matrícula:</label>
        <span>${this.currentUser.matricula}</span>
      </div>
      <div class="profile-field">
        <label>Nombre:</label>
        <span>${this.currentUser.nombre}</span>
      </div>
      <div class="profile-field">
        <label>Apellidos:</label>
        <span>${this.currentUser.apellidos}</span>
      </div>
      <div class="profile-field">
        <label>Email:</label>
        <span>${this.currentUser.email}</span>
      </div>
      <div class="profile-field">
        <label>Tipo de Usuario:</label>
        <span class="role-badge ${this.currentUser.tipoUsuario}">
          ${this.currentUser.tipoUsuario.charAt(0).toUpperCase() + this.currentUser.tipoUsuario.slice(1)}
        </span>
      </div>
      <div class="profile-field">
        <label>Fecha de Registro:</label>
        <span>${new Date(this.currentUser.fechaRegistro).toLocaleDateString()}</span>
      </div>
      ${this.currentUser.tipoUsuario === "estudiante" ? `` : ``}
      <div class="profile-actions">
        <button class="btn-primary" onclick="window.dashboardManager.showEditProfile()">
          Editar Perfil
        </button>
        <button class="btn-outline" onclick="window.dashboardManager.showChangePassword()">
          Cambiar Contraseña
        </button>
      </div>
    `
  }

  // Initialize event listeners
  initializeEventListeners() {
    // Chat functionality
    document.addEventListener("DOMContentLoaded", () => {
      const sendButton = document.getElementById("sendMessage")
      const chatInput = document.getElementById("chatInput")

      if (sendButton) {
        sendButton.addEventListener("click", () => this.sendMessage())
      }

      if (chatInput) {
        chatInput.addEventListener("keypress", (e) => {
          if (e.key === "Enter") {
            this.sendMessage()
          }
        })
      }
    })
  }

  // Send chat message
  async sendMessage() {
    const chatInput = document.getElementById("chatInput")
    if (!chatInput || !chatInput.value.trim()) return

    const message = {
      userId: this.currentUser.matricula,
      userName: `${this.currentUser.nombre} ${this.currentUser.apellidos}`,
      content: chatInput.value.trim(),
      timestamp: new Date(),
    }

    await window.db.addMessage(message)
    chatInput.value = ""

    // Reload chat if currently viewing
    if (this.activeTab === "chat") {
      await this.loadChatPanel()
    }
  }

  // Mark notification as read
  async markNotificationRead(notificationId) {
    await window.db.markNotificationAsRead(notificationId)
    await this.loadNotificationsPanel()
  }

  // Task management methods (to be implemented in next phase)
  createNewTask() {
    alert("Función de crear tarea - próximamente")
  }

  editTask(taskId) {
    alert(`Editar tarea ${taskId} - próximamente`)
  }

  deleteTask(taskId) {
    alert(`Eliminar tarea ${taskId} - próximamente`)
  }

  markTaskComplete(taskId) {
    alert(`Marcar tarea ${taskId} como completada - próximamente`)
  }

  showEditProfile() {
    alert("Editar perfil - próximamente")
  }

  showChangePassword() {
    alert("Cambiar contraseña - próximamente")
  }

  getIconSVG(iconName) {
    const icons = {
      users: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </svg>`,
      book: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
      </svg>`,
      graduation: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
        <path d="M6 12v5c3 3 9 3 12 0v-5"></path>
      </svg>`,
      clock: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12,6 12,12 16,14"></polyline>
      </svg>`,
    }

    return icons[iconName] || icons.book
  }
}

// Initialize global dashboard manager
window.dashboardManager = new DashboardManager()
