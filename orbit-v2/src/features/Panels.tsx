export function Family() {
  return (
    <>
      <section className="view board" id="calendar">
        <div id="hTabs">
          {[
            "Today",
            "Calendar",
            "To-Do-List",
            "Rewards",
            "Meals",
            "Cookbook",
            "Shopping",
          ].map((x) => (
            <button type="button" key={x}>
              {x}
            </button>
          ))}
        </div>
        <div id="hStatus" role="status"></div>
        <div id="hBody"></div>
        <dialog id="hDialog">
          <div className="cbar">
            <h2 id="hHeading"></h2>
            <button id="hClose">Close</button>
          </div>
          <form id="hForm"></form>
          <p id="hError" role="alert"></p>
        </dialog>
        <div className="cbar">
          <div>
            <button id="cPrev" aria-label="Previous period">
              ‹
            </button>
            <button id="cToday">Today</button>
            <button id="cNext" aria-label="Next period">
              ›
            </button>
          </div>
          <h2 id="cPeriod"></h2>
          <div id="cModes">
            <button id="cMonth">Month</button>
            <button id="cWeek">Week</button>
            <button id="cAgenda">Agenda</button>
          </div>
          <button id="cAdd">＋ Event</button>
        </div>
        <div className="cbar cfilters">
          <div id="cPeople"></div>
          <button id="cTheme">Dark</button>
          <button id="cRefresh" aria-label="Refresh calendar">
            ↻
          </button>
        </div>
        <div id="cStatus" role="status"></div>
        <div id="cGrid"></div>
        <dialog id="cDay">
          <div className="cbar">
            <h2 id="cDate"></h2>
            <button id="cBack">Close</button>
          </div>
          <div id="cList"></div>
          <button id="cNew">＋ Add event</button>
        </dialog>
        <dialog id="cEditor">
          <form id="cForm">
            <div className="cbar">
              <h2 id="cHeading"></h2>
              <button id="cClose" type="button">
                Close
              </button>
            </div>
            <label>
              Calendar<select id="cOwner" required></select>
            </label>
            <label>
              Event
              <input id="cTitle" required maxLength={300} />
            </label>
            <label className="cCheck">
              <input type="checkbox" id="cAll" />
              All day
            </label>
            <div className="cTimes">
              <label>
                Starts
                <input id="cStart" required />
              </label>
              <label>
                Ends
                <input id="cEnd" required />
              </label>
            </div>
            <label>
              Location
              <input id="cWhere" />
            </label>
            <label>
              Notes<textarea id="cNotes" rows={3}></textarea>
            </label>
            <span id="cFeedback" role="status"></span>
            <div className="cbar">
              <button id="cDelete" type="button">
                Delete
              </button>
              <button id="cSave">Save event</button>
            </div>
          </form>
        </dialog>
      </section>
      <button id="cSleep" hidden aria-label="Return to calendar">
        <span>
          <strong id="cClock"></strong>
          <span id="cLong"></span>
          <span id="cWeather"></span>
          <small id="cPhotoMsg"></small>
        </span>
      </button>
    </>
  );
}
export function Contents() {
  return (
    <>
      <section id="contents" className="view">
        <div className="section-intro">
          <div>
            <div className="eyebrow">HOME &amp; CONTENTS / REGISTER</div>
            <h2>Everything in the house.</h2>
          </div>
          <p>
            Appliances and belongings by room, with purchase details, warranty,
            service history, manuals and receipts.
          </p>
        </div>
        <div className="toolbar">
          <button id="invAdd" type="button">
            Add item
          </button>
          <input
            id="invSearch"
            type="search"
            placeholder="Search items"
            aria-label="Search items"
          />
          <button id="invExport" type="button">
            Export list (CSV)
          </button>
          <span id="invNote" role="status" aria-live="polite"></span>
        </div>
        <div id="invStats" className="inv-stats"></div>
        <div
          id="invChips"
          className="chips"
          role="group"
          aria-label="Categories"
        ></div>
        <div id="invList"></div>
      </section>
      <dialog id="itemDlg" aria-labelledby="dlgTitle" autoFocus tabIndex={-1}>
        <form id="itemForm" autoComplete="off">
          <div className="eyebrow">HOME &amp; CONTENTS</div>
          <h2 id="dlgTitle">Item</h2>
          <div className="fgrid">
            <label className="wide">
              Name
              <input id="f_name" required placeholder="e.g. Dishwasher" />
            </label>
            <label>
              Category
              <input id="f_cat" list="catList" placeholder="e.g. Kitchen" />
            </label>
            <datalist id="catList"></datalist>
            <label>
              Brand
              <input id="f_brand" />
            </label>
            <label>
              Model
              <input id="f_model" />
            </label>
            <label>
              Serial number
              <input id="f_serial" />
            </label>
            <label>
              Purchase date
              <input id="f_pdate" type="date" />
            </label>
            <label>
              Price (USD)
              <input
                id="f_price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
              />
            </label>
            <label>
              Bought from
              <input id="f_store" />
            </label>
            <label>
              Warranty ends
              <input id="f_wend" type="date" />
            </label>
            <label className="wide">
              Manual link
              <input
                id="f_manual"
                type="url"
                placeholder="https://… (link to the manual online)"
              />
            </label>
            <label>
              Last serviced
              <input id="f_serv" type="date" />
            </label>
            <label>
              Service every (mo)
              <input
                id="f_int"
                type="number"
                min="1"
                max="120"
                inputMode="numeric"
                placeholder="If applicable"
              />
            </label>
            <label className="wide">
              Notes<textarea id="f_notes" rows={2}></textarea>
            </label>
          </div>
          <div className="eyebrow">RECEIPTS &amp; PHOTOS</div>
          <div className="row">
            <label className="btn" id="scanLbl">
              Scan receipt
              <input
                id="scanIn"
                type="file"
                accept="image/*"
                capture="environment"
                hidden
              />
            </label>
            <label className="btn" id="addLbl">
              Add photos
              <input id="addIn" type="file" accept="image/*" multiple hidden />
            </label>
            <select id="attType" aria-label="Type of photo">
              <option>Receipt</option>
              <option>Manual page</option>
              <option>Serial label</option>
              <option>Other</option>
            </select>
            <label className="chk">
              <input id="attEnh" type="checkbox" defaultChecked /> Clean up as a
              document
            </label>
          </div>
          <p className="note" id="attNote"></p>
          <div id="thumbs" className="thumbs"></div>
          <div className="row dlg-actions">
            <button type="submit" id="itemSave">
              Save
            </button>
            <button type="button" id="itemCancel">
              Cancel
            </button>
            <button type="button" id="itemDelete" className="danger" hidden>
              Delete item
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
export function Garden() {
  return (
    <>
      <section className="view" id="garden">
        <div className="grow">
          {[
            "Crop picker",
            "What to plant",
            "My garden",
            "Watering",
            "Harvest",
            "Care guide",
          ].map((label, i) => (
            <button type="button" data-g={"tab " + ((i + 5) % 6)} key={label}>
              {label}
            </button>
          ))}
        </div>
        <div id="plantResults" />
      </section>
      <dialog id="gardenForm" />
    </>
  );
}
export function Cameras() {
  return (
    <section className="view" id="cameras">
      <div id="cw40">
        <div className="cwbar">
          <strong id="meter" />
          <select id="columns" aria-label="Columns" />
          <label>
            <input id="continuous" type="checkbox" />
            Continuous
          </label>
          <button className="cwgo" id="play">
            ▶ Play all
          </button>
          <button id="stop">■ Stop all</button>
          <button id="expand">Wall mode</button>
          <button id="refresh">Refresh stills</button>
        </div>
        <div className="cwnote" />
        <div className="cwgrid" />
      </div>
    </section>
  );
}
