document.addEventListener("DOMContentLoaded", function () {
    updateClock();
    setInterval(updateClock, 1000);
    setInterval(updateWaitingTimes, 1000);
    openTab('inboundTab');
    loadSavedData();
    initParticles();

    document.querySelectorAll('.dock').forEach(dock => {
        dock.addEventListener('click', function (e) {
            // No action needed
        });
    });

    window.addEventListener('storage', function (event) {
        if (event.key === 'queueData') loadQueueData();
        else if (event.key === 'dockData') loadDockData();
        else if (event.key === 'inboundData') loadInboundData();
    });
});

function formatDate(date) {
    const pad = (num) => String(num).padStart(2, '0');
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${month}/${day}/${year} ${hours}:${minutes}:${seconds} ${ampm}`;
}

function parseDateString(dateStr) {
    const standardPattern = /^(\d{1,2}\/\d{1,2}\/\d{4}\s\d{1,2}:\d{2}:\d{2}\s(?:AM|PM))$/;
    if (standardPattern.test(dateStr)) {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) return date;
    }
    const localeDate = new Date(dateStr);
    if (!isNaN(localeDate.getTime())) return localeDate;
    return null;
}

function formatDateForInput(date) {
    const pad = (num) => String(num).padStart(2, '0');
    const year = date.getFullYear();
    const month = pad(date.getMonth() + 1);
    const day = pad(date.getDate());
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function parseDateFromInput(dateStr) {
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) {
        return formatDate(date);
    }
    return null;
}

function calculateWaitingTime(arrivalTime) {
    const arrivalDate = parseDateString(arrivalTime);
    if (!arrivalDate) return "Invalid Time";
    const now = new Date();
    const diffMs = now - arrivalDate;
    const totalMinutes = Math.floor(diffMs / 60000);
    if (totalMinutes >= 60) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours} hr ${minutes} min`;
    }
    return `${totalMinutes} min`;
}

function calculateWaitingTimeForInbound(arrivalTime, loadingStart) {
    const arrivalDate = parseDateString(arrivalTime);
    const startDate = parseDateString(loadingStart);
    if (!arrivalDate || !startDate) return "Invalid Time";
    const diffMs = startDate - arrivalDate;
    const totalMinutes = Math.floor(diffMs / 60000);
    if (totalMinutes >= 60) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours} hr ${minutes} min`;
    }
    return `${totalMinutes} min`;
}

function calculateTotalLoadingTime(start, end) {
    const startDate = parseDateString(start);
    const endDate = parseDateString(end);
    if (!startDate || !endDate) return "N/A";
    const diffMs = endDate - startDate;
    const totalMinutes = Math.floor(diffMs / 60000);
    if (totalMinutes >= 60) {
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        return `${hours} hr ${minutes} min`;
    }
    return `${totalMinutes} min`;
}

function updateWaitingTimes() {
    const queueLists = document.querySelectorAll("#queueList");
    queueLists.forEach(queueList => {
        const rows = queueList.rows;
        for (let i = 0; i < rows.length; i++) {
            const arrivalTime = rows[i].cells[6].textContent;
            const waitingTimeCell = rows[i].cells[7];
            waitingTimeCell.textContent = calculateWaitingTime(arrivalTime);
        }
    });
    const inboundList = document.getElementById("inboundList");
    const inboundRows = inboundList.rows;
    for (let i = 0; i < inboundRows.length; i++) {
        const arrivalTime = inboundRows[i].cells[6].textContent;
        const loadingStart = inboundRows[i].cells[7].textContent;
        const waitingTimeCell = inboundRows[i].cells[9];
        waitingTimeCell.textContent = calculateWaitingTimeForInbound(arrivalTime, loadingStart);
    }
}

function updateClock() {
    let now = new Date();
    document.getElementById("clock").innerText = now.toLocaleTimeString();
}

function openTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-button').forEach(button => button.classList.remove('active'));
    document.getElementById(tabName).classList.add('active');
    const activeButton = document.querySelector(`[onclick="openTab('${tabName}')"]`);
    if (activeButton) activeButton.classList.add('active');
    if (tabName === 'loadingTab') filterQueue('all');
    document.getElementById(tabName).classList.add('animate__animated', 'animate__fadeIn');
}

function showWarning(message) {
    Swal.fire({
        title: 'Warning!',
        html: `<span style="text-align: center; display: block;">${message}</span>`,
        icon: 'warning',
        confirmButtonText: 'Okay',
        confirmButtonColor: '#F9A825',
        buttonsStyling: true,
        customClass: { confirmButton: 'swal2-confirm custom-swal-button' },
        didOpen: () => {
            initModalParticles();
        }
    });
}

function showSuccess(message) {
    Swal.fire({
        title: 'Success!',
        text: message,
        icon: 'success',
        confirmButtonText: 'Okay',
        confirmButtonColor: '#28A745',
        buttonsStyling: true,
        customClass: { confirmButton: 'swal2-confirm custom-swal-button' },
        didOpen: () => {
            initModalParticles();
        }
    });
}

function saveQueueData() {
    const queueRows = [];
    const queueList = document.querySelector("#queueTab #queueList");
    const rows = queueList.rows;
    
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].cells;
        const arrivalStatusSpan = cells[5].querySelector('.arrival-status');
        const statusClass = arrivalStatusSpan ? arrivalStatusSpan.className.replace('arrival-status', '').trim() : '';
        
        queueRows.push({
            queueNumber: cells[0].textContent,
            clusterNumber: cells[1].textContent,
            plateNumber: cells[2].textContent,
            trucker: cells[3].textContent,
            truckType: cells[4].textContent,
            arrivalStatus: cells[5].textContent,
            statusClass: statusClass,
            arrivalTime: cells[6].textContent
        });
    }
    
    localStorage.setItem('queueData', JSON.stringify(queueRows));
    loadQueueData();
}

function saveDockData() {
    const dockData = [];
    
    for (let i = 1; i <= 12; i++) {
        const dockId = `dock${i}`;
        const dockElement = document.getElementById(dockId);
        
        if (dockElement && dockElement.classList.contains('assigned')) {
            const contentElement = dockElement.querySelector('.dock-content');
            const truckerElement = contentElement.querySelector('p:nth-child(1) span');
            const foElement = contentElement.querySelector('p:nth-child(2) span');
            const plateElement = contentElement.querySelector('p:nth-child(3) span');
            const typeElement = contentElement.querySelector('p:nth-child(4) span');
            const arrivalTimeElement = contentElement.querySelector('p:nth-child(5) span');
            const statusElement = contentElement.querySelector('p:nth-child(6) span');
            const loadingStartElement = contentElement.querySelector('p:nth-child(7) span');
            
            if (truckerElement && foElement && plateElement && typeElement && arrivalTimeElement && statusElement) {
                dockData.push({
                    dockId: dockId,
                    trucker: truckerElement.textContent,
                    clusterNumber: foElement.textContent,
                    plateNumber: plateElement.textContent,
                    truckType: typeElement.textContent,
                    arrivalTime: arrivalTimeElement.textContent,
                    arrivalStatus: statusElement.textContent,
                    statusClass: statusElement.className.replace('arrival-status', '').trim(),
                    loadingStart: loadingStartElement.textContent === 'Not Started' ? '' : loadingStartElement.textContent
                });
            }
        }
    }
    
    localStorage.setItem('dockData', JSON.stringify(dockData));
}

function saveInboundData() {
    const inboundData = [];
    const inboundList = document.getElementById("inboundList");
    const rows = inboundList.rows;
    
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].cells;
        const arrivalStatusSpan = cells[5].querySelector('.arrival-status');
        const statusClass = arrivalStatusSpan ? arrivalStatusSpan.className.replace('arrival-status', '').trim() : '';
        
        inboundData.push({
            number: cells[0].textContent,
            clusterNumber: cells[1].textContent,
            plateNumber: cells[2].textContent,
            trucker: cells[3].textContent,
            truckType: cells[4].textContent,
            arrivalStatus: cells[5].textContent,
            statusClass: statusClass,
            arrivalTime: cells[6].textContent,
            loadingStart: cells[7].textContent,
            loadingEnd: cells[8].textContent,
            waitingTime: cells[9].textContent,
            totalLoadingTime: cells[10].textContent
        });
    }
    
    localStorage.setItem('inboundData', JSON.stringify(inboundData));
}

function loadQueueData() {
    const queueData = localStorage.getItem('queueData');
    const queueLists = document.querySelectorAll("#queueList");
    
    queueLists.forEach(queueList => {
        queueList.innerHTML = '';
        if (queueData) {
            const queueRows = JSON.parse(queueData);
            
            queueRows.forEach(rowData => {
                let row = queueList.insertRow();
                let category = '';
                if (rowData.truckType.includes('DD')) category = 'double-decker';
                else if (['10 WV'].includes(rowData.truckType)) category = 'wing-van';
                else if (['L300'].includes(rowData.truckType)) category = 'l300';
                row.setAttribute('data-category', category);
                if (queueList.closest('#queueTab')) {
                    row.innerHTML = `
                        <td>${rowData.queueNumber}</td>
                        <td>${rowData.clusterNumber}</td>
                        <td>${rowData.plateNumber}</td>
                        <td>${rowData.trucker}</td>
                        <td>${rowData.truckType}</td>
                        <td><span class="arrival-status ${rowData.statusClass}">${rowData.arrivalStatus}</span></td>
                        <td>${rowData.arrivalTime}</td>
                        <td>${calculateWaitingTime(rowData.arrivalTime)}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="assign-btn" onclick="assignDock('${rowData.queueNumber}')"><i class="fas fa-truck"></i> Assign</button>
                                <button class="remove-btn" onclick="removeFromQueue('${rowData.queueNumber}')"><i class="fas fa-trash"></i> Remove</button>
                            </div>
                        </td>
                    `;
                } else {
                    row.innerHTML = `
                        <td>${rowData.queueNumber}</td>
                        <td>${rowData.clusterNumber}</td>
                        <td>${rowData.plateNumber}</td>
                        <td>${rowData.trucker}</td>
                        <td>${rowData.truckType}</td>
                        <td><span class="arrival-status ${rowData.statusClass}">${rowData.arrivalStatus}</span></td>
                        <td>${rowData.arrivalTime}</td>
                        <td>${calculateWaitingTime(rowData.arrivalTime)}</td>
                    `;
                }
            });
        }
    });
}

function loadDockData() {
    // Reset all docks to unassigned state
    for (let i = 1; i <= 12; i++) {
        const dockElement = document.getElementById(`dock${i}`);
        if (dockElement) {
            dockElement.classList.remove('assigned');
            const contentElement = dockElement.querySelector('.dock-content');
            if (contentElement) {
                contentElement.innerHTML = '';
            }
        }
    }

    // Load and apply current dock assignments
    const dockData = localStorage.getItem('dockData');
    if (dockData) {
        const docks = JSON.parse(dockData);
        docks.forEach(dock => {
            const dockElement = document.getElementById(dock.dockId);
            if (dockElement) {
                dockElement.classList.add('assigned');
                const contentElement = dockElement.querySelector('.dock-content');
                contentElement.innerHTML = `
                    <p><i class="fas fa-user"></i> Trucker: <span>${dock.trucker}</span></p>
                    <p><i class="fas fa-file-alt"></i> PO: <span>${dock.clusterNumber}</span></p>
                    <p><i class="fas fa-id-card"></i> Plate: <span>${dock.plateNumber}</span></p>
                    <p><i class="fas fa-truck"></i> Type: <span>${dock.truckType}</span></p>
                    <p><i class="fas fa-clock"></i> Arrival: <span>${dock.arrivalTime}</span></p>
                    <p><i class="fas fa-info-circle"></i> Status: <span class="arrival-status ${dock.statusClass}">${dock.arrivalStatus}</span></p>
                    <p><i class="fas fa-hourglass-start"></i> Loading Start: <span>${dock.loadingStart || 'Not Started'}</span></p>
                    <div class="dock-buttons">
                        <button class="remove-dock-btn" onclick="removeFromDock('${dock.dockId}')"><i class="fas fa-sign-out-alt"></i> Remove</button>
                        <button class="start-loading-btn" onclick="startLoading('${dock.dockId}')"><i class="fas fa-hourglass-start"></i> Start Loading</button>
                    </div>
                `;
            }
        });
    }
}

function loadInboundData() {
    const inboundData = localStorage.getItem('inboundData');
    const inboundList = document.getElementById("inboundList");
    inboundList.innerHTML = '';
    if (inboundData) {
        const inboundRows = JSON.parse(inboundData);
        inboundRows.forEach((rowData, index) => {
            let row = inboundList.insertRow();
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${rowData.clusterNumber}</td>
                <td>${rowData.plateNumber}</td>
                <td>${rowData.trucker}</td>
                <td>${rowData.truckType}</td>
                <td><span class="arrival-status ${rowData.statusClass}">${rowData.arrivalStatus}</span></td>
                <td>${rowData.arrivalTime}</td>
                <td>${rowData.loadingStart}</td>
                <td>${rowData.loadingEnd}</td>
                <td>${rowData.waitingTime}</td>
                <td>${rowData.totalLoadingTime}</td>
                <td>
                    <div class="action-buttons">
                        <button class="edit-btn" onclick="editInboundEntry(${index})"><i class="fas fa-edit"></i> Edit</button>
                        <button class="remove-btn" onclick="removeFromInbound(${index})"><i class="fas fa-trash"></i> Remove</button>
                    </div>
                </td>
            `;
        });
    }
}

function loadSavedData() {
    loadQueueData();
    loadDockData();
    loadInboundData();
}

function addToQueue() {
    const clusterNumber = document.getElementById("clusterNumber").value.trim();
    const plateNumber = document.getElementById("plateNumber").value.trim();
    const trucker = document.getElementById("trucker").value;
    const truckType = document.getElementById("truckType").value;
    const arrivalStatus = document.getElementById("arrivalStatus").value;

    if (!clusterNumber || !plateNumber || !trucker || !truckType || !arrivalStatus) {
        showWarning("Please fill in all fields!");
        return;
    }

    const queueList = document.querySelector("#queueTab #queueList");
    const queueData = JSON.parse(localStorage.getItem('queueData')) || [];
    const queueNumber = queueData.length + 1;
    const arrivalTime = formatDate(new Date());
    let statusClass = '';
    if (arrivalStatus === "On Time") statusClass = "on-time";
    else if (arrivalStatus === "Early Arrival") statusClass = "early-arrival";
    else if (arrivalStatus === "Late Arrival") statusClass = "late-arrival";

    let category = '';
    if (truckType.includes('DD')) category = 'double-decker';
    else if (['10 WV'].includes(truckType)) category = 'wing-van';
    else if (['L300'].includes(truckType)) category = 'l300';

    const row = queueList.insertRow();
    row.setAttribute('data-category', category);
    row.innerHTML = `
        <td>${queueNumber}</td>
        <td>${clusterNumber}</td>
        <td>${plateNumber}</td>
        <td>${trucker}</td>
        <td>${truckType}</td>
        <td><span class="arrival-status ${statusClass}">${arrivalStatus}</span></td>
        <td>${arrivalTime}</td>
        <td>${calculateWaitingTime(arrivalTime)}</td>
        <td>
            <div class="action-buttons">
                <button class="assign-btn" onclick="assignDock('${queueNumber}')"><i class="fas fa-truck"></i> Assign</button>
                <button class="remove-btn" onclick="removeFromQueue('${queueNumber}')"><i class="fas fa-trash"></i> Remove</button>
            </div>
        </td>
    `;

    saveQueueData();

    document.getElementById("clusterNumber").value = '';
    document.getElementById("plateNumber").value = '';
    document.getElementById("trucker").value = '';
    document.getElementById("truckType").value = '';
    document.getElementById("arrivalStatus").value = '';
}

function removeFromQueue(queueNumber) {
    const queueData = JSON.parse(localStorage.getItem('queueData')) || [];
    const updatedQueue = queueData.filter(row => row.queueNumber !== queueNumber);
    updatedQueue.forEach((row, index) => {
        row.queueNumber = (index + 1).toString();
    });
    localStorage.setItem('queueData', JSON.stringify(updatedQueue));
    loadQueueData();
}

function assignDock(queueNumber) {
    const queueData = JSON.parse(localStorage.getItem('queueData')) || [];
    const queueEntry = queueData.find(row => row.queueNumber === queueNumber);
    if (!queueEntry) {
        showWarning("Queue entry not found!");
        return;
    }

    const modalContent = `
        <div class="edit-entry-group">
            <div class="edit-entry-row single">
                <label>CLUSTER #</label>
                <input type="text" value="${queueEntry.clusterNumber}" readonly>
            </div>
            <div class="edit-entry-row single">
                <label>Plate Number</label>
                <input type="text" value="${queueEntry.plateNumber}" readonly>
            </div>
            <div class="edit-entry-row single">
                <label>Trucker</label>
                <input type="text" value="${queueEntry.trucker}" readonly>
            </div>
            <div class="edit-entry-row single">
                <label>Assigning</label>
                <input type="text" value="${queueEntry.trucker} - ${queueEntry.plateNumber} (Queue #${queueEntry.queueNumber})" readonly>
            </div>
            <div class="edit-entry-row single">
                <label>Select Dock</label>
                <div class="dock-preview-enhanced">
                    ${Array.from({ length: 12 }, (_, i) => {
                        const dockNum = i + 1;
                        const dockElement = document.getElementById(`dock${dockNum}`);
                        const status = dockElement.classList.contains('assigned') ? 'occupied' : 'available';
                        return `<span class="dock-preview-enhanced-item ${status}" data-dock="dock${dockNum}"><i class="fas fa-warehouse"></i> WHSE Dock ${dockNum}</span>`;
                    }).join('')}
                </div>
            </div>
        </div>
        <canvas class="modal-particle-canvas"></canvas>
    `;

    Swal.fire({
        title: 'Assign to Dock',
        html: modalContent,
        showCancelButton: true,
        confirmButtonText: 'Assign',
        cancelButtonText: 'Cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            document.querySelectorAll('.dock-preview-enhanced-item').forEach(item => {
                item.addEventListener('click', function () {
                    if (this.classList.contains('occupied')) {
                        showWarning("This dock is already occupied! Please select another dock.");
                        return;
                    }
                    document.querySelectorAll('.dock-preview-enhanced-item').forEach(i => i.classList.remove('selected'));
                    this.classList.add('selected');
                });
            });
            initModalParticles();
        },
        preConfirm: () => {
            const selectedDock = document.querySelector('.dock-preview-enhanced-item.selected');
            if (!selectedDock) {
                Swal.showValidationMessage('Please select a dock!');
                return false;
            }
            return {
                dockId: selectedDock.getAttribute('data-dock')
            };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const { dockId } = result.value;
            const dockElement = document.getElementById(dockId);
            dockElement.classList.add('assigned');
            const contentElement = dockElement.querySelector('.dock-content');
            contentElement.innerHTML = `
                <p><i class="fas fa-user"></i> Trucker: <span>${queueEntry.trucker}</span></p>
                <p><i class="fas fa-file-alt"></i> PO: <span>${queueEntry.clusterNumber}</span></p>
                <p><i class="fas fa-id-card"></i> Plate: <span>${queueEntry.plateNumber}</span></p>
                <p><i class="fas fa-truck"></i> Type: <span>${queueEntry.truckType}</span></p>
                <p><i class="fas fa-clock"></i> Arrival: <span>${queueEntry.arrivalTime}</span></p>
                <p><i class="fas fa-info-circle"></i> Status: <span class="arrival-status ${queueEntry.statusClass}">${queueEntry.arrivalStatus}</span></p>
                <p><i class="fas fa-hourglass-start"></i> Loading Start: <span>Not Started</span></p>
                <div class="dock-buttons">
                    <button class="remove-dock-btn" onclick="removeFromDock('${dockId}')"><i class="fas fa-sign-out-alt"></i> Remove</button>
                    <button class="start-loading-btn" onclick="startLoading('${dockId}')"><i class="fas fa-hourglass-start"></i> Start Loading</button>
                </div>
            `;

            removeFromQueue(queueNumber);
            saveDockData();
            showSuccess("Truck assigned to dock successfully!");
        }
    });
}

function removeFromDock(dockId) {
    const dockElement = document.getElementById(dockId);
    const contentElement = dockElement.querySelector('.dock-content');
    const trucker = contentElement.querySelector('p:nth-child(1) span').textContent;
    const clusterNumber = contentElement.querySelector('p:nth-child(2) span').textContent;
    const plateNumber = contentElement.querySelector('p:nth-child(3) span').textContent;
    const truckType = contentElement.querySelector('p:nth-child(4) span').textContent;
    const arrivalTime = contentElement.querySelector('p:nth-child(5) span').textContent;
    const arrivalStatus = contentElement.querySelector('p:nth-child(6) span').textContent;
    const statusClass = contentElement.querySelector('p:nth-child(6) span').className.replace('arrival-status', '').trim();
    const loadingStart = contentElement.querySelector('p:nth-child(7) span').textContent;

    if (loadingStart === 'Not Started') {
        showWarning("Loading not started yet! Please start loading first.");
        return;
    }

    Swal.fire({
        title: 'Complete Loading',
        html: `
            <div class="edit-entry-group">
                <div class="edit-entry-row">
                    <div>
                        <label>Loading End Time</label>
                        <input type="datetime-local" id="loadingEndTime" value="${formatDateForInput(new Date())}">
                    </div>
                </div>
            </div>
            <canvas class="modal-particle-canvas"></canvas>
        `,
        showCancelButton: true,
        confirmButtonText: 'Complete',
        cancelButtonText: 'Cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        },
        preConfirm: () => {
            const loadingEndTime = document.getElementById('loadingEndTime').value;
            if (!loadingEndTime) {
                Swal.showValidationMessage('Please select a loading end time!');
                return false;
            }
            return parseDateFromInput(loadingEndTime);
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const loadingEnd = result.value;
            const inboundList = document.getElementById("inboundList");
            const row = inboundList.insertRow();
            row.innerHTML = `
                <td>${inboundList.rows.length}</td>
                <td>${clusterNumber}</td>
                <td>${plateNumber}</td>
                <td>${trucker}</td>
                <td>${truckType}</td>
                <td><span class="arrival-status ${statusClass}">${arrivalStatus}</span></td>
                <td>${arrivalTime}</td>
                <td>${loadingStart}</td>
                <td>${loadingEnd}</td>
                <td>${calculateWaitingTimeForInbound(arrivalTime, loadingStart)}</td>
                <td>${calculateTotalLoadingTime(loadingStart, loadingEnd)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="edit-btn" onclick="editInboundEntry(${inboundList.rows.length - 1})"><i class="fas fa-edit"></i> Edit</button>
                        <button class="remove-btn" onclick="removeFromInbound(${inboundList.rows.length - 1})"><i class="fas fa-trash"></i> Remove</button>
                    </div>
                </td>
            `;

            dockElement.classList.remove('assigned');
            contentElement.innerHTML = '';
            saveDockData();
            saveInboundData();
            showSuccess("Loading completed and moved to Inbound Monitoring!");
        }
    });
}

function startLoading(dockId) {
    const dockElement = document.getElementById(dockId);
    const contentElement = dockElement.querySelector('.dock-content');
    const loadingStartSpan = contentElement.querySelector('p:nth-child(7) span');

    if (loadingStartSpan.textContent !== 'Not Started') {
        showWarning("Loading already started!");
        return;
    }

    Swal.fire({
        title: 'Start Loading?',
        text: "This will set the loading start time to current time.",
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Yes, start it!',
        cancelButtonText: 'No, cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const startTime = formatDate(new Date());
            loadingStartSpan.textContent = startTime;
            saveDockData();
            showSuccess("Loading started successfully!");
        }
    });
}

function editInboundEntry(index) {
    const inboundData = JSON.parse(localStorage.getItem('inboundData')) || [];
    const entry = inboundData[index];
    if (!entry) {
        showWarning("Inbound entry not found!");
        return;
    }

    const modalContent = `
        <div class="edit-entry-group">
            <div class="edit-entry-row">
                <div>
                    <label>CLUSTER #</label>
                    <input type="text" id="editPoNumber" value="${entry.clusterNumber}">
                </div>
                <div>
                    <label>Plate Number</label>
                    <input type="text" id="editPlateNumber" value="${entry.plateNumber}">
                </div>
            </div>
            <div class="edit-entry-row">
                <div>
                    <label>Trucker</label>
                    <select id="editTrucker">
                        <option value="">Select Trucker</option>
                        <option ${entry.trucker === 'PROJECT DREAM' ? 'selected' : ''}>PROJECT DREAM</option>
                        <option ${entry.trucker === 'LLEYTON' ? 'selected' : ''}>LLEYTON</option>
                        <option ${entry.trucker === 'AIR SPEED' ? 'selected' : ''}>AIR SPEED</option>
                        <option ${entry.trucker === 'PCL' ? 'selected' : ''}>PCL</option>
                        <option ${entry.trucker === 'FAST NGMA' ? 'selected' : ''}>FAST NGMA</option>
                        <option ${entry.trucker === 'FAST SLZ' ? 'selected' : ''}>FAST SLZ</option>
                        <option ${entry.trucker === 'FAST SGMA' ? 'selected' : ''}>FAST SGMA</option>
                    </select>
                </div>
                <div>
                    <label>Truck Type</label>
                    <select id="editTruckType">
                        <option value="">Select Truck Type</option>
                        <option ${entry.truckType === '10 WV' ? 'selected' : ''}>10 WV</option>
                        <option ${entry.truckType === 'L300' ? 'selected' : ''}>L300</option>
                    </select>
                </div>
            </div>
            <div class="edit-entry-row">
                <div>
                    <label>Arrival Status</label>
                    <select id="editArrivalStatus">
                        <option value="">Arrival Status</option>
                        <option ${entry.arrivalStatus === 'On Time' ? 'selected' : ''}>On Time</option>
                        <option ${entry.arrivalStatus === 'Early Arrival' ? 'selected' : ''}>Early Arrival</option>
                        <option ${entry.arrivalStatus === 'Late Arrival' ? 'selected' : ''}>Late Arrival</option>
                    </select>
                </div>
                <div>
                    <label>Arrival Time</label>
                    <input type="datetime-local" id="editArrivalTime" value="${formatDateForInput(parseDateString(entry.arrivalTime))}">
                </div>
            </div>
            <div class="edit-entry-row">
                <div>
                    <label>Loading Start</label>
                    <input type="datetime-local" id="editLoadingStart" value="${formatDateForInput(parseDateString(entry.loadingStart))}">
                </div>
                <div>
                    <label>Loading End</label>
                    <input type="datetime-local" id="editLoadingEnd" value="${formatDateForInput(parseDateString(entry.loadingEnd))}">
                </div>
            </div>
        </div>
        <canvas class="modal-particle-canvas"></canvas>
    `;

    Swal.fire({
        title: 'Edit Inbound Entry',
        html: modalContent,
        showCancelButton: true,
        confirmButtonText: 'Save',
        cancelButtonText: 'Cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        },
        preConfirm: () => {
            const clusterNumber = document.getElementById('editPoNumber').value.trim();
            const plateNumber = document.getElementById('editPlateNumber').value.trim();
            const trucker = document.getElementById('editTrucker').value;
            const truckType = document.getElementById('editTruckType').value;
            const arrivalStatus = document.getElementById('editArrivalStatus').value;
            const arrivalTime = document.getElementById('editArrivalTime').value;
            const loadingStart = document.getElementById('editLoadingStart').value;
            const loadingEnd = document.getElementById('editLoadingEnd').value;

            if (!clusterNumber || !plateNumber || !trucker || !truckType || !arrivalStatus || !arrivalTime || !loadingStart || !loadingEnd) {
                Swal.showValidationMessage('Please fill in all fields!');
                return false;
            }

            return {
                clusterNumber,
                plateNumber,
                trucker,
                truckType,
                arrivalStatus,
                arrivalTime: parseDateFromInput(arrivalTime),
                loadingStart: parseDateFromInput(loadingStart),
                loadingEnd: parseDateFromInput(loadingEnd)
            };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const updatedEntry = result.value;
            let statusClass = '';
            if (updatedEntry.arrivalStatus === "On Time") statusClass = "on-time";
            else if (updatedEntry.arrivalStatus === "Early Arrival") statusClass = "early-arrival";
            else if (updatedEntry.arrivalStatus === "Late Arrival") statusClass = "late-arrival";

            inboundData[index] = {
                number: (index + 1).toString(),
                clusterNumber: updatedEntry.clusterNumber,
                plateNumber: updatedEntry.plateNumber,
                trucker: updatedEntry.trucker,
                truckType: updatedEntry.truckType,
                arrivalStatus: updatedEntry.arrivalStatus,
                statusClass: statusClass,
                arrivalTime: updatedEntry.arrivalTime,
                loadingStart: updatedEntry.loadingStart,
                loadingEnd: updatedEntry.loadingEnd,
                waitingTime: calculateWaitingTimeForInbound(updatedEntry.arrivalTime, updatedEntry.loadingStart),
                totalLoadingTime: calculateTotalLoadingTime(updatedEntry.loadingStart, updatedEntry.loadingEnd)
            };

            localStorage.setItem('inboundData', JSON.stringify(inboundData));
            loadInboundData();
            showSuccess("Inbound entry updated successfully!");
        }
    });
}

function removeFromInbound(index) {
    const inboundData = JSON.parse(localStorage.getItem('inboundData')) || [];
    inboundData.splice(index, 1);
    localStorage.setItem('inboundData', JSON.stringify(inboundData));
    loadInboundData();
}

function clearQueueData() {
    Swal.fire({
        title: 'Are you sure?',
        text: "This will clear all queue data!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, clear it!',
        cancelButtonText: 'No, cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        }
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('queueData');
            loadQueueData();
            showSuccess("Queue data cleared successfully!");
        }
    });
}

function clearAllInboundData() {
    Swal.fire({
        title: 'Are you sure?',
        text: "This will clear all inbound data!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, clear it!',
        cancelButtonText: 'No, cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        }
    }).then((result) => {
        if (result.isConfirmed) {
            localStorage.removeItem('inboundData');
            loadInboundData();
            showSuccess("Inbound data cleared successfully!");
        }
    });
}

function filterQueue(category) {
    const queueList = document.querySelector("#loadingTab #queueList");
    const rows = queueList.rows;
    document.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[onclick="filterQueue('${category}')"]`).classList.add('active');

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (category === 'all' || row.getAttribute('data-category') === category) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    }
}

function exportToExcel() {
    const inboundData = JSON.parse(localStorage.getItem('inboundData')) || [];
    if (inboundData.length === 0) {
        showWarning("No inbound data to export!");
        return;
    }

    const worksheetData = inboundData.map((row, index) => ({
        '#': index + 1,
        'CLUSTER #': row.clusterNumber,
        'Plate Number': row.plateNumber,
        'Trucker': row.trucker,
        'Truck Type': row.truckType,
        'Arrival Status': row.arrivalStatus,
        'Arrival Time': row.arrivalTime,
        'Loading Start': row.loadingStart,
        'Loading End': row.loadingEnd,
        'Waiting Time': row.waitingTime,
        'Total Loading Time': row.totalLoadingTime
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Monitoring");
    const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    XLSX.writeFile(workbook, `Data Monitoring - ${today}.xlsx`);
    showSuccess("Data exported to Excel successfully!");
}

function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particlesArray = [];
    const numberOfParticles = 100;

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = Math.random() * 1 - 0.5;
            this.speedY = Math.random() * 1 - 0.5;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.size > 0.2) this.size -= 0.01;
        }
        draw() {
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
        }
    }

    function init() {
        for (let i = 0; i < numberOfParticles; i++) {
            particlesArray.push(new Particle());
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < particlesArray.length; i++) {
            particlesArray[i].update();
            particlesArray[i].draw();
            if (particlesArray[i].size <= 0.2) {
                particlesArray.splice(i, 1);
                i--;
            }
        }
        requestAnimationFrame(animate);
    }

    init();
    animate();
}

function initModalParticles() {
    const canvas = document.querySelector('.modal-particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;

    const particlesArray = [];
    const numberOfParticles = 50;

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2 + 1;
            this.speedX = Math.random() * 0.5 - 0.25;
            this.speedY = Math.random() * 0.5 - 0.25;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.size > 0.1) this.size -= 0.005;
        }
        draw() {
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
        }
    }

    function init() {
        for (let i = 0; i < numberOfParticles; i++) {
            particlesArray.push(new Particle());
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < particlesArray.length; i++) {
            particlesArray[i].update();
            particlesArray[i].draw();
            if (particlesArray[i].size <= 0.1) {
                particlesArray.splice(i, 1);
                i--;
            }
        }
        requestAnimationFrame(animate);
    }

    init();
    animate();
}

function initiateCall() {
    const queueData = JSON.parse(localStorage.getItem('queueData')) || [];
    if (queueData.length === 0) {
        showWarning("No trucks in queue to call!");
        return;
    }

    let truckOptions = queueData.map(row => 
        `<option value="${row.queueNumber}">${row.trucker} - ${row.plateNumber} (CLUSTER #: ${row.clusterNumber}, Queue #${row.queueNumber})</option>`
    ).join('');

    const modalContent = `
        <div class="edit-entry-group">
            <div class="edit-entry-row single">
                <label>Select Truck to Call</label>
                <select id="callQueueNumber">
                    <option value="">Select Truck</option>
                    ${truckOptions}
                </select>
            </div>
            <div class="edit-entry-row single">
                <label>Select Dock to Assign</label>
                <div class="dock-preview-enhanced">
                    ${Array.from({ length: 12 }, (_, i) => {
                        const dockNum = i + 1;
                        const dockElement = document.getElementById(`dock${dockNum}`);
                        const status = dockElement.classList.contains('assigned') ? 'occupied' : 'available';
                        return `<span class="dock-preview-enhanced-item ${status}" data-dock="dock${dockNum}"><i class="fas fa-warehouse"></i> WHSE Dock ${dockNum}</span>`;
                    }).join('')}
                </div>
            </div>
        </div>
        <canvas class="modal-particle-canvas"></canvas>
    `;

    Swal.fire({
        title: 'Call Truck to Dock',
        html: modalContent,
        showCancelButton: true,
        confirmButtonText: 'Call',
        cancelButtonText: 'Cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            document.querySelectorAll('.dock-preview-enhanced-item').forEach(item => {
                item.addEventListener('click', function () {
                    if (this.classList.contains('occupied')) {
                        showWarning("This dock is already occupied! Please select another dock.");
                        return;
                    }
                    document.querySelectorAll('.dock-preview-enhanced-item').forEach(i => i.classList.remove('selected'));
                    this.classList.add('selected');
                });
            });
            initModalParticles();
        },
        preConfirm: () => {
            const queueNumber = document.getElementById('callQueueNumber').value;
            const selectedDock = document.querySelector('.dock-preview-enhanced-item.selected');
            if (!queueNumber) {
                Swal.showValidationMessage('Please select a truck!');
                return false;
            }
            if (!selectedDock) {
                Swal.showValidationMessage('Please select a dock!');
                return false;
            }
            return {
                queueNumber: queueNumber,
                dockId: selectedDock.getAttribute('data-dock')
            };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const { queueNumber, dockId } = result.value;
            const queueEntry = queueData.find(row => row.queueNumber === queueNumber);
            if (!queueEntry) {
                showWarning("Selected truck not found!");
                return;
            }
            const dockNumber = dockId.replace('dock', '');
            const message = `Attention, truck with CLUSTER # ${queueEntry.clusterNumber}, trucker ${queueEntry.trucker}, plate number ${queueEntry.plateNumber}. Please proceed to Dock ${dockNumber}.`;
            speakMessage(message);
            showSuccess("Call announcement made!");
        }
    });
}

function initiateMNCWindowCall() {
    const queueData = JSON.parse(localStorage.getItem('queueData')) || [];
    if (queueData.length === 0) {
        showWarning("No trucks in queue to call!");
        return;
    }

    let truckOptions = queueData.map(row => 
        `<option value="${row.queueNumber}">${row.trucker} - ${row.plateNumber} (CLUSTER #: ${row.clusterNumber}, Queue #${row.queueNumber})</option>`
    ).join('');

    const modalContent = `
        <div class="edit-entry-group">
            <div class="edit-entry-row single">
                <label>Select Truck to Call</label>
                <select id="callQueueNumber">
                    <option value="">Select Truck</option>
                    ${truckOptions}
                </select>
            </div>
        </div>
        <canvas class="modal-particle-canvas"></canvas>
    `;

    Swal.fire({
        title: 'Call Truck to MNC Window',
        html: modalContent,
        showCancelButton: true,
        confirmButtonText: 'Call',
        cancelButtonText: 'Cancel',
        customClass: { confirmButton: 'swal2-confirm', cancelButton: 'swal2-cancel' },
        didOpen: () => {
            initModalParticles();
        },
        preConfirm: () => {
            const queueNumber = document.getElementById('callQueueNumber').value;
            if (!queueNumber) {
                Swal.showValidationMessage('Please select a truck!');
                return false;
            }
            return {
                queueNumber: queueNumber
            };
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const { queueNumber } = result.value;
            const queueEntry = queueData.find(row => row.queueNumber === queueNumber);
            if (!queueEntry) {
                showWarning("Selected truck not found!");
                return;
            }
            const message = `CLUSTER # ${queueEntry.clusterNumber} PLATE NUMBER ${queueEntry.plateNumber} PLEASE PROCEED TO MNC WINDOW NOW THANKYOU`;
            speakMessage(message);
            showSuccess("Call announcement made!");
        }
    });
}

let voices = [];
const synth = window.speechSynthesis;
synth.onvoiceschanged = () => {
    voices = synth.getVoices();
};

function speakMessage(message) {
    if (!synth) {
        console.error("SpeechSynthesis not supported");
        return;
    }
    const utterance = new SpeechSynthesisUtterance(message);
    // Prioritize premium female voices
    const premiumFemaleVoice = voices.find(voice => 
        (voice.name.toLowerCase().includes('google') || 
         voice.name.toLowerCase().includes('microsoft') || 
         voice.name.toLowerCase().includes('zira') || 
         voice.name.toLowerCase().includes('samantha') || 
         voice.name.toLowerCase().includes('premium')) &&
        (voice.gender === 'female' || 
         voice.name.toLowerCase().includes('female') || 
         voice.name.toLowerCase().includes('woman'))
    );
    // Fallback to any premium voice
    const premiumVoice = premiumFemaleVoice || voices.find(voice => 
        voice.name.toLowerCase().includes('google') || 
        voice.name.toLowerCase().includes('microsoft') || 
        voice.name.toLowerCase().includes('zira') || 
        voice.name.toLowerCase().includes('samantha') ||
        voice.name.toLowerCase().includes('premium')
    );
    // Fallback to any female voice
    const femaleVoice = premiumVoice || voices.find(voice => 
        voice.name.toLowerCase().includes('female') || 
        voice.gender === 'female' || 
        voice.name.toLowerCase().includes('woman')
    );
    utterance.voice = femaleVoice || voices[0]; // Use first available voice if none found
    if (!premiumFemaleVoice) {
        console.warn("No premium female voice found, using fallback.");
    }
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1.2;
    utterance.volume = 1.0;
    synth.speak(utterance);
}